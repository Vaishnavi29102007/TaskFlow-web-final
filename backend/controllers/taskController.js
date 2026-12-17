const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const logActivity = require('../utils/logActivity');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populateTask = (query) =>
  query
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

// @desc    Create a new task (Admin only)
// @route   POST /api/tasks
// @access  Private (Admin)
const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, status, assignedTo, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }

    if (priority && !Task.TASK_PRIORITIES.includes(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority value.' });
    }

    if (status && !Task.TASK_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    let assigneeUser = null;
    if (assignedTo) {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({ success: false, message: 'Invalid assignee ID.' });
      }
      assigneeUser = await User.findById(assignedTo).select('name email role');
      if (!assigneeUser) {
        return res.status(404).json({ success: false, message: 'Assigned team member not found.' });
      }
    }

    let parsedDueDate = null;
    if (dueDate) {
      parsedDueDate = new Date(dueDate);
      if (Number.isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid due date format.' });
      }
    }

    const task = await Task.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      priority: priority || 'Medium',
      status: status || 'To Do',
      assignedTo: assigneeUser ? assigneeUser._id : null,
      createdBy: req.user._id,
      dueDate: parsedDueDate,
    });

    const populated = await populateTask(Task.findById(task._id));

    await logActivity({
      userId: req.user._id,
      action: 'TASK_CREATED',
      taskId: task._id,
      description: `${req.user.name} created task "${task.title}"${
        assigneeUser ? ` and assigned it to ${assigneeUser.name}` : ''
      }`,
    });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get tasks with search, filters, sorting & RBAC scoping
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { search, status, priority, assignedTo, deadline, sort } = req.query;
    const filter = {};

    // Role-based access control: standard users can only view tasks assigned to them
    if (req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo) {
      if (assignedTo === 'unassigned') {
        filter.assignedTo = null;
      } else if (mongoose.Types.ObjectId.isValid(assignedTo)) {
        filter.assignedTo = assignedTo;
      } else {
        return res.status(400).json({ success: false, message: 'Invalid assignedTo filter.' });
      }
    }

    if (search && search.trim()) {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (status && status !== 'all') {
      if (!Task.TASK_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    if (priority && priority !== 'all') {
      if (!Task.TASK_PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, message: 'Invalid priority filter.' });
      }
      filter.priority = priority;
    }

    if (deadline && deadline !== 'all') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      const endOfWeek = new Date(endOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

      if (deadline === 'overdue') {
        filter.dueDate = { $lt: now, $ne: null };
        filter.status = filter.status || { $ne: 'Completed' };
      } else if (deadline === 'today') {
        filter.dueDate = { $gte: startOfToday, $lte: endOfToday };
      } else if (deadline === 'week') {
        filter.dueDate = { $gte: startOfToday, $lte: endOfWeek };
      } else if (deadline === 'upcoming') {
        filter.dueDate = { $gte: now };
        filter.status = filter.status || { $ne: 'Completed' };
      } else if (deadline === 'none') {
        filter.dueDate = null;
      }
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'dueDateAsc') {
      sortOption = { dueDate: 1, createdAt: -1 };
    } else if (sort === 'dueDateDesc') {
      sortOption = { dueDate: -1, createdAt: -1 };
    }

    const tasks = await populateTask(Task.find(filter).sort(sortOption));

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task by ID
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    if (
      req.user.role !== 'admin' &&
      (!task.assignedTo || task.assignedTo._id.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this task.',
      });
    }

    return res.status(200).json({ success: true, task });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (Admin for all tasks/fields; User for permitted fields on own assigned tasks)
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (!isAdmin && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this task.',
      });
    }

    const { title, description, priority, status, assignedTo, dueDate } = req.body;

    if (!isAdmin) {
      // Standard users cannot reassign tasks or alter task deadline/title if restricted;
      // enforce that assignedTo cannot be changed by non-admin.
      if (
        assignedTo !== undefined &&
        String(assignedTo || '') !== String(task.assignedTo || '')
      ) {
        return res.status(403).json({
          success: false,
          message: 'Only admins can assign or reassign tasks.',
        });
      }
    }

    const previousStatus = task.status;
    const previousAssignee = task.assignedTo ? task.assignedTo.toString() : null;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ success: false, message: 'Task title cannot be empty.' });
      }
      task.title = title.trim();
    }

    if (description !== undefined) {
      task.description = description ? description.trim() : '';
    }

    if (priority !== undefined) {
      if (!Task.TASK_PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, message: 'Invalid priority value.' });
      }
      task.priority = priority;
    }

    if (status !== undefined) {
      if (!Task.TASK_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value.' });
      }
      task.status = status;
    }

    if (dueDate !== undefined) {
      if (!dueDate) {
        task.dueDate = null;
      } else {
        const parsed = new Date(dueDate);
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid due date format.' });
        }
        task.dueDate = parsed;
      }
    }

    let reassignedUser = null;
    if (isAdmin && assignedTo !== undefined) {
      if (!assignedTo) {
        task.assignedTo = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
          return res.status(400).json({ success: false, message: 'Invalid assignee ID.' });
        }
        reassignedUser = await User.findById(assignedTo).select('name email role');
        if (!reassignedUser) {
          return res.status(404).json({ success: false, message: 'Assigned team member not found.' });
        }
        task.assignedTo = reassignedUser._id;
      }
    }

    await task.save();
    const populated = await populateTask(Task.findById(task._id));

    const newAssignee = task.assignedTo ? task.assignedTo.toString() : null;
    if (previousAssignee !== newAssignee) {
      await logActivity({
        userId: req.user._id,
        action: 'TASK_ASSIGNED',
        taskId: task._id,
        description: reassignedUser
          ? `${req.user.name} assigned "${task.title}" to ${reassignedUser.name}`
          : `${req.user.name} unassigned "${task.title}"`,
      });
    } else if (previousStatus !== task.status) {
      await logActivity({
        userId: req.user._id,
        action: 'TASK_STATUS_CHANGED',
        taskId: task._id,
        description: `${req.user.name} moved "${task.title}" from ${previousStatus} to ${task.status}`,
      });
    } else {
      await logActivity({
        userId: req.user._id,
        action: 'TASK_UPDATED',
        taskId: task._id,
        description: `${req.user.name} updated "${task.title}"`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task status only (Kanban drag-and-drop & quick status change)
// @route   PATCH /api/tasks/:id/status
// @access  Private
const updateTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status || !Task.TASK_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be To Do, In Progress, or Completed.',
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();

    if (!isAdmin && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: 'You can only change the status of tasks assigned to you.',
      });
    }

    const previousStatus = task.status;
    task.status = status;
    await task.save();

    const populated = await populateTask(Task.findById(task._id));

    if (previousStatus !== status) {
      await logActivity({
        userId: req.user._id,
        action: 'TASK_STATUS_CHANGED',
        taskId: task._id,
        description: `${req.user.name} moved "${task.title}" from ${previousStatus} to ${status}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Task status updated.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task (Admin only)
// @route   DELETE /api/tasks/:id
// @access  Private (Admin)
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const taskTitle = task.title;
    await task.deleteOne();

    await logActivity({
      userId: req.user._id,
      action: 'TASK_DELETED',
      taskId: null,
      description: `${req.user.name} deleted task "${taskTitle}"`,
    });

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};

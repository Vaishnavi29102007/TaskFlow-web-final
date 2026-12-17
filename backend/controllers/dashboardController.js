const Task = require('../models/Task');
const Activity = require('../models/Activity');

// @desc    Get dynamic dashboard analytics from MongoDB
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const baseFilter = isAdmin ? {} : { assignedTo: req.user._id };

    const tasks = await Task.find(baseFilter)
      .populate('assignedTo', 'name email role')
      .lean();

    const now = new Date();

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
    const pendingTasks = tasks.filter((t) => t.status === 'To Do').length;
    const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now
    ).length;

    const completionPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const priorityCounts = { Low: 0, Medium: 0, High: 0 };
    tasks.forEach((t) => {
      if (priorityCounts[t.priority] !== undefined) {
        priorityCounts[t.priority] += 1;
      }
    });

    const priorityDistribution = [
      { priority: 'Low', count: priorityCounts.Low },
      { priority: 'Medium', count: priorityCounts.Medium },
      { priority: 'High', count: priorityCounts.High },
    ];

    // Weekly productivity over the last 7 days
    const weeklyProductivity = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
      const label = day.toLocaleDateString('en-US', { weekday: 'short' });

      const created = tasks.filter((t) => {
        const createdAt = new Date(t.createdAt);
        return createdAt >= day && createdAt < nextDay;
      }).length;

      const completed = tasks.filter((t) => {
        if (t.status !== 'Completed') return false;
        const updatedAt = new Date(t.updatedAt);
        return updatedAt >= day && updatedAt < nextDay;
      }).length;

      weeklyProductivity.push({
        day: label,
        date: day.toISOString().slice(0, 10),
        created,
        completed,
      });
    }

    const upcomingDeadlines = tasks
      .filter((t) => t.status !== 'Completed' && t.dueDate)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 6);

    return res.status(200).json({
      success: true,
      stats: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionPercentage,
        priorityDistribution,
        weeklyProductivity,
        upcomingDeadlines,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent workspace/personal activities
// @route   GET /api/dashboard/activities
// @access  Private
const getDashboardActivities = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role !== 'admin') {
      const userTasks = await Task.find({ assignedTo: req.user._id }).select('_id').lean();
      const taskIds = userTasks.map((t) => t._id);
      query = {
        $or: [{ user: req.user._id }, { task: { $in: taskIds } }],
      };
    }

    const activities = await Activity.find(query)
      .populate('user', 'name email role')
      .populate('task', 'title status priority')
      .sort({ timestamp: -1 })
      .limit(20)
      .lean();

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDashboardActivities,
};

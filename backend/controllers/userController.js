const User = require('../models/User');
const Task = require('../models/Task');
const logActivity = require('../utils/logActivity');

// @desc    Get all team members with task counts
// @route   GET /api/users
// @access  Private
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: 1 }).lean();

    const taskStats = await Task.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          assignedCount: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
          inProgressCount: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(taskStats.map((s) => [s._id.toString(), s]));

    const enrichedUsers = users.map((u) => {
      const stat = statsMap.get(u._id.toString()) || {
        assignedCount: 0,
        completedCount: 0,
        inProgressCount: 0,
      };
      return {
        ...u,
        assignedCount: stat.assignedCount,
        completedCount: stat.completedCount,
        inProgressCount: stat.inProgressCount,
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedUsers.length,
      users: enrichedUsers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user by ID
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [assignedCount, completedCount] = await Promise.all([
      Task.countDocuments({ assignedTo: user._id }),
      Task.countDocuments({ assignedTo: user._id, status: 'Completed' }),
    ]);

    return res.status(200).json({
      success: true,
      user: {
        ...user,
        assignedCount,
        completedCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new team member (Admin only)
// @route   POST /api/users
// @access  Private (Admin)
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const targetRole = role && ['admin', 'user'].includes(role) ? role : 'user';
    const normalizedEmail = email.trim().toLowerCase();

    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A team member with this email already exists.',
      });
    }

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: targetRole,
    });

    await logActivity({
      userId: req.user._id,
      action: 'USER_ADDED',
      description: `${req.user.name} added team member ${newUser.name} (${newUser.role})`,
    });

    return res.status(201).json({
      success: true,
      message: 'Team member created successfully.',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt,
        assignedCount: 0,
        completedCount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile, password, or role
// @route   PUT /api/users/:id
// @access  Private (Self for name/password; Admin for role or other users)
const updateUser = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id).select('+password');
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isSelf = targetUser._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isSelf && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update another user profile.',
      });
    }

    const { name, role, currentPassword, newPassword } = req.body;

    if (role !== undefined && role !== targetUser.role) {
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only admins can change user roles.',
        });
      }
      if (!['admin', 'user'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role value.' });
      }
      if (targetUser.role === 'admin' && role === 'user') {
        const adminCount = await User.countDocuments({ role: 'admin' });
        if (adminCount <= 1) {
          return res.status(400).json({
            success: false,
            message: 'Cannot demote the last remaining administrator.',
          });
        }
      }
      targetUser.role = role;
    }

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Name must be at least 2 characters.',
        });
      }
      targetUser.name = name.trim();
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (!isSelf) {
        return res.status(403).json({
          success: false,
          message: 'You can only change your own password here.',
        });
      }
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.',
        });
      }
      const isMatch = await targetUser.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect.',
        });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters long.',
        });
      }
      targetUser.password = newPassword;
    }

    await targetUser.save();

    await logActivity({
      userId: req.user._id,
      action: 'USER_UPDATED',
      description: isSelf
        ? `${req.user.name} updated their account settings`
        : `${req.user.name} updated ${targetUser.name}'s member profile`,
    });

    const [assignedCount, completedCount] = await Promise.all([
      Task.countDocuments({ assignedTo: targetUser._id }),
      Task.countDocuments({ assignedTo: targetUser._id, status: 'Completed' }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        createdAt: targetUser.createdAt,
        assignedCount,
        completedCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete team member (Admin only)
// @route   DELETE /api/users/:id
// @access  Private (Admin)
const deleteUser = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own active admin account.',
      });
    }

    await Task.updateMany({ assignedTo: targetUser._id }, { $set: { assignedTo: null } });
    await targetUser.deleteOne();

    await logActivity({
      userId: req.user._id,
      action: 'USER_REMOVED',
      description: `${req.user.name} removed team member ${targetUser.name}`,
    });

    return res.status(200).json({
      success: true,
      message: 'Team member removed and their tasks unassigned.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};

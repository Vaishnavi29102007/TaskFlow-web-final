const Activity = require('../models/Activity');

const logActivity = async ({ userId, action, taskId = null, description }) => {
  try {
    await Activity.create({
      user: userId,
      action,
      task: taskId,
      description,
    });
  } catch (error) {
    console.error('Activity log error:', error.message);
  }
};

module.exports = logActivity;

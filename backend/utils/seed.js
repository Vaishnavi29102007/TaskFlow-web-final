const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    const shouldReset = process.argv.includes('--reset');
    if (shouldReset) {
      await Promise.all([User.deleteMany({}), Task.deleteMany({}), Activity.deleteMany({})]);
      console.log('Cleared existing database collections.');
    }

    const existingUsers = await User.countDocuments();
    if (existingUsers > 0 && !shouldReset) {
      console.log('Database already contains users. Use "node utils/seed.js --reset" to reseed.');
      await mongoose.disconnect();
      return;
    }

    const admin = await User.create({
      name: 'Elena Vance',
      email: 'elena@taskflow.io',
      password: 'Password123!',
      role: 'admin',
    });

    const member1 = await User.create({
      name: 'Marcus Chen',
      email: 'marcus@taskflow.io',
      password: 'Password123!',
      role: 'user',
    });

    const member2 = await User.create({
      name: 'Sofia Patel',
      email: 'sofia@taskflow.io',
      password: 'Password123!',
      role: 'user',
    });

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const tasks = await Task.insertMany([
      {
        title: 'Finalize Q4 Product Roadmap',
        description: 'Align engineering milestones with customer feedback and executive OKRs.',
        status: 'Completed',
        priority: 'High',
        assignedTo: admin._id,
        createdBy: admin._id,
        dueDate: new Date(now - 2 * dayMs),
        createdAt: new Date(now - 5 * dayMs),
        updatedAt: new Date(now - 1 * dayMs),
      },
      {
        title: 'Implement OAuth2 SSO Callback',
        description: 'Handle token exchange and session hydration for enterprise workspaces.',
        status: 'In Progress',
        priority: 'High',
        assignedTo: member1._id,
        createdBy: admin._id,
        dueDate: new Date(now + 2 * dayMs),
        createdAt: new Date(now - 4 * dayMs),
        updatedAt: new Date(now - 1 * dayMs),
      },
      {
        title: 'Design Analytics Export Modal',
        description: 'Support CSV and JSON exports with date range filtering.',
        status: 'To Do',
        priority: 'Medium',
        assignedTo: member2._id,
        createdBy: admin._id,
        dueDate: new Date(now + 5 * dayMs),
        createdAt: new Date(now - 3 * dayMs),
        updatedAt: new Date(now - 3 * dayMs),
      },
      {
        title: 'Fix Notification Polling Memory Leak',
        description: 'Clean up interval timers on route transitions inside DashboardLayout.',
        status: 'In Progress',
        priority: 'High',
        assignedTo: member1._id,
        createdBy: admin._id,
        dueDate: new Date(now - 1 * dayMs), // Overdue sample
        createdAt: new Date(now - 6 * dayMs),
        updatedAt: new Date(now - 2 * dayMs),
      },
      {
        title: 'Update Onboarding Checklist Copy',
        description: 'Refine welcome tooltips and empty-state guidance for new team members.',
        status: 'Completed',
        priority: 'Low',
        assignedTo: member2._id,
        createdBy: admin._id,
        dueDate: new Date(now + 1 * dayMs),
        createdAt: new Date(now - 2 * dayMs),
        updatedAt: new Date(now),
      },
      {
        title: 'Audit MongoDB Compound Indexes',
        description: 'Verify query plans on tasks filtered by assignedTo, status, and dueDate.',
        status: 'To Do',
        priority: 'Medium',
        assignedTo: admin._id,
        createdBy: admin._id,
        dueDate: new Date(now + 7 * dayMs),
        createdAt: new Date(now - 1 * dayMs),
        updatedAt: new Date(now - 1 * dayMs),
      },
    ]);

    await Activity.insertMany([
      {
        user: admin._id,
        action: 'TASK_CREATED',
        task: tasks[1]._id,
        description: `${admin.name} created task "${tasks[1].title}" and assigned it to ${member1.name}`,
        timestamp: new Date(now - 4 * dayMs),
      },
      {
        user: member2._id,
        action: 'TASK_STATUS_CHANGED',
        task: tasks[4]._id,
        description: `${member2.name} moved "${tasks[4].title}" from In Progress to Completed`,
        timestamp: new Date(now - 3600 * 1000),
      },
    ]);

    console.log('Seeded sample TaskFlow workspace:');
    console.log('  Admin:  elena@taskflow.io  / Password123!');
    console.log('  Member: marcus@taskflow.io / Password123!');
    console.log('  Member: sofia@taskflow.io  / Password123!');

    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed error:', error.message);
    process.exit(1);
  }
};

seedData();

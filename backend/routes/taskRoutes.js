const express = require('express');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .post(authorize('admin'), createTask)
  .get(getTasks);

router
  .route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(authorize('admin'), deleteTask);

router.patch('/:id/status', updateTaskStatus);

module.exports = router;

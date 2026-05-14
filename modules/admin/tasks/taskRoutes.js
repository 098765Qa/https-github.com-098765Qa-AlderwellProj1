// backend/modules/admin/tasks/taskRoutes.js

const express = require('express');
const router = express.Router();
const taskController = require('./taskController');

// Correct middleware path (3 levels up)
const {
  requireLogin: requireAuth,
  requireAdmin
} = require("../../../middleware/auth");

// -----------------------------
// VIEW ROUTES
// -----------------------------

// My Tasks (staff sees only their own)
router.get('/my', requireAuth, taskController.getMyTasks);

// All Tasks (everyone can view)
router.get('/all', requireAuth, taskController.listAllTasks);

// -----------------------------
// ADMIN-ONLY ROUTES
// -----------------------------

// Add Task
router.get('/add', requireAuth, requireAdmin, taskController.showAddTask);
router.post('/add', requireAuth, requireAdmin, taskController.addTask);

// Edit Task
router.get('/:id/edit', requireAuth, requireAdmin, taskController.showEditTask);
router.post('/:id/edit', requireAuth, requireAdmin, taskController.updateTask);

// Delete Task
router.post('/:id/delete', requireAuth, requireAdmin, taskController.deleteTask);

// -----------------------------
// STAFF + ADMIN ROUTES
// -----------------------------

// Complete Task (staff can only complete their own)
router.post('/:id/complete', requireAuth, taskController.completeTask);

module.exports = router;

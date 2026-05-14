const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

// Models
const Task = require("./task.model");
const Activity = require("../activity/activity.model");

// -----------------------------
// AUTH + ROLE MIDDLEWARE
// -----------------------------
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

// -----------------------------
// RATE LIMIT + SLOWDOWN
// -----------------------------
const taskLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: "Too many task requests"
});

const taskSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 20,
  delayMs: 300
});

// -----------------------------
// SANITIZATION
// -----------------------------
router.use(mongoSanitize());
router.use(xss());

// -----------------------------
// VALIDATION
// -----------------------------
const taskSchema = Joi.object({
  title: Joi.string().max(200).required(),
  description: Joi.string().max(2000).allow(""),
  assignedTo: Joi.string().required(),
  dueDate: Joi.date().optional()
});

// -----------------------------
// GET TASKS (ADMIN: all, STAFF: own)
// -----------------------------
router.get(
  "/",
  requireAuth,
  taskLimiter,
  taskSlowdown,
  async (req, res) => {
    try {
      const filter = {};

      // Staff only sees their own tasks
      if (req.user.role === "staff") {
        filter.assignedTo = req.user._id;
      }

      // Admin sees all tasks
      const tasks = await Task.find(filter)
        .populate("assignedTo", "name email")
        .populate("assignedBy", "name email")
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, tasks });
    } catch (err) {
      console.error("Error loading tasks:", err);
      res.status(500).json({ error: "Failed to load tasks" });
    }
  }
);

// -----------------------------
// CREATE TASK (ADMIN ONLY)
// -----------------------------
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  taskLimiter,
  taskSlowdown,
  async (req, res) => {
    try {
      const { error, value } = taskSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const task = await Task.create({
        ...value,
        assignedBy: req.user._id
      });

      await Activity.create({
        message: "Task created",
        type: "task-create",
        meta: { user: req.user._id, taskId: task._id }
      });

      res.json({ success: true, task });
    } catch (err) {
      console.error("Task creation error:", err);
      res.status(500).json({ error: "Failed to create task" });
    }
  }
);

// -----------------------------
// EDIT TASK (ADMIN ONLY)
// -----------------------------
router.post(
  "/:id/edit",
  requireAuth,
  requireRole("admin"),
  taskLimiter,
  taskSlowdown,
  async (req, res) => {
    try {
      const { title, description, dueDate, status } = req.body;

      const task = await Task.findById(req.params.id);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }

      task.title = title || task.title;
      task.description = description || "";
      task.dueDate = dueDate || null;
      task.status = status || task.status;

      await task.save();

      await Activity.create({
        message: "Task updated",
        type: "task-edit",
        meta: { user: req.user._id, taskId: task._id }
      });

      res.json({ success: true, task });
    } catch (err) {
      console.error("Task edit error:", err);
      res.status(500).json({ error: "Failed to update task" });
    }
  }
);

// -----------------------------
// DELETE TASK (ADMIN ONLY)
// -----------------------------
router.post(
  "/:id/delete",
  requireAuth,
  requireRole("admin"),
  taskLimiter,
  taskSlowdown,
  async (req, res) => {
    try {
      const task = await Task.findById(req.params.id);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }

      await task.deleteOne();

      await Activity.create({
        message: "Task deleted",
        type: "task-delete",
        meta: { user: req.user._id, taskId: req.params.id }
      });

      res.json({ success: true });
    } catch (err) {
      console.error("Task delete error:", err);
      res.status(500).json({ error: "Failed to delete task" });
    }
  }
);

module.exports = router;
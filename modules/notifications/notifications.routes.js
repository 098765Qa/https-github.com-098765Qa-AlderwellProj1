// backend/modules/notifications/notifications.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

// ✅ Correct modular imports
const Notification = require("./notification.model");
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
const notifLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 50,
  message: "Too many notification requests"
});

const notifSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 25,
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
const createNotificationSchema = Joi.object({
  title: Joi.string().max(200).required(),
  message: Joi.string().max(2000).required(),
  userId: Joi.string().required()
});

// -----------------------------
// GET NOTIFICATIONS (ADMIN: all, STAFF: own)
// -----------------------------
router.get(
  "/",
  requireAuth,
  notifLimiter,
  notifSlowdown,
  async (req, res) => {
    try {
      const filter = {};

      if (req.user.role === "staff") {
        filter.userId = req.user._id;
      }

      const notifications = await Notification.find(filter)
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, notifications });
    } catch (err) {
      res.status(500).json({ error: "Failed to load notifications" });
    }
  }
);

// -----------------------------
// CREATE NOTIFICATION (ADMIN ONLY)
// -----------------------------
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  notifLimiter,
  notifSlowdown,
  async (req, res) => {
    try {
      const { error, value } = createNotificationSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const notif = await Notification.create(value);

      await Activity.create({
        message: "Notification created",
        type: "notification-create",
        meta: { user: req.user._id, notificationId: notif._id }
      });

      res.json({ success: true, notification: notif });
    } catch (err) {
      res.status(500).json({ error: "Failed to create notification" });
    }
  }
);

module.exports = router;
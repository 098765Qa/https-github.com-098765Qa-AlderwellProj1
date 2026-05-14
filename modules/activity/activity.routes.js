// backend/modules/activity/activity.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");

// ✅ Correct modular model import
const Activity = require("./activity.model");

// ---------------------------------------------
// AUTH MIDDLEWARE
// ---------------------------------------------
function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Unauthenticated" });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// ---------------------------------------------
// RATE LIMIT + SLOWDOWN
// ---------------------------------------------
const activityLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: "Too many activity log requests",
});

const activitySlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 20,
  delayMs: 300,
});

// ---------------------------------------------
// SANITIZATION
// ---------------------------------------------
router.use(mongoSanitize());
router.use(xss());

// ---------------------------------------------
// GET ACTIVITY LOGS (ADMIN ONLY)
// ---------------------------------------------
router.get(
  "/",
  requireAuth,
  requireAdmin,
  activityLimiter,
  activitySlowdown,
  async (req, res) => {
    try {
      const logs = await Activity.find()
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      res.json({ success: true, logs });
    } catch (err) {
      console.error("Activity log error:", err);
      res.status(500).json({ success: false, error: "Failed to load logs" });
    }
  }
);

module.exports = router;
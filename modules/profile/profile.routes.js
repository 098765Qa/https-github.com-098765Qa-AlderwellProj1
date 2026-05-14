// modules/profile/profile.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");
const bcrypt = require("bcryptjs");

const User = require("../users/users.model");
const Activity = require("../activity/activity.model");

// -----------------------------
// AUTH MIDDLEWARE
// -----------------------------
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  next();
}

// -----------------------------
// RATE LIMIT + SLOWDOWN
// -----------------------------
const profileLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many profile update attempts"
});

const profileSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 10,
  delayMs: 300
});

// -----------------------------
// SANITIZATION + NO-CACHE
// -----------------------------
router.use(mongoSanitize());
router.use(xss());
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// -----------------------------
// VALIDATION SCHEMA
// -----------------------------
const profileSchema = Joi.object({
  name: Joi.string().max(100).optional(),
  password: Joi.string().min(8).max(100).optional()
}).min(1);

// -----------------------------
// UPDATE PROFILE (SELF ONLY)
// -----------------------------
router.post(
  "/update",
  requireAuth,
  profileLimiter,
  profileSlowdown,
  async (req, res) => {
    try {
      // Validate input
      const { error, value } = profileSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      // Only allow user to update THEIR OWN profile
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ error: "User not found" });

      // Update name
      if (value.name) {
        user.name = value.name;
      }

      // Update password
      if (value.password) {
        user.password = await bcrypt.hash(value.password, 12);
      }

      await user.save();

      // Log activity
      await Activity.create({
        message: "Profile updated",
        type: "profile-update",
        meta: { user: req.user._id }
      });

      res.json({ success: true });

    } catch (err) {
      console.error("Profile update error:", err);

      await Activity.create({
        message: `Profile update error: ${err.message}`,
        type: "error",
        meta: { stack: err.stack }
      });

      res.status(500).json({ error: "Failed to update profile" });
    }
  }
);

module.exports = router;
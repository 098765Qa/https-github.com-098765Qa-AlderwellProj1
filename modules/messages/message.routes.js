// modules/messages/message.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

const Message = require("./message.model");
const Activity = require("../activity/activity.model");


// -----------------------------
// AUTH + ROLE MIDDLEWARE
// -----------------------------
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  next();
}

// Staff can message admin; admin can message staff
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
const msgLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: "Too many message requests"
});

const msgSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 20,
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
// VALIDATION SCHEMAS
// -----------------------------
const sendMessageSchema = Joi.object({
  text: Joi.string().max(2000).required(),
  receiverId: Joi.string().required()
});

// -----------------------------
// GET MESSAGES FOR LOGGED-IN USER
// -----------------------------
router.get(
  "/",
  requireAuth,
  msgLimiter,
  msgSlowdown,
  async (req, res) => {
    try {
      const userId = req.user._id.toString();

      const messages = await Message.find({
        $or: [{ senderId: userId }, { receiverId: userId }]
      })
        .sort({ createdAt: 1 })
        .lean();

      res.json({ success: true, messages });

    } catch (err) {
      console.error("Message fetch error:", err);
      res.status(500).json({ error: "Failed to load messages" });
    }
  }
);

// -----------------------------
// SEND A MESSAGE
// -----------------------------
router.post(
  "/send",
  requireAuth,
  msgLimiter,
  msgSlowdown,
  async (req, res) => {
    try {
      const { error, value } = sendMessageSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const msg = await Message.create({
        senderId: req.user._id,
        receiverId: value.receiverId,
        text: value.text
      });

      await Activity.create({
        message: "Message sent",
        type: "message-send",
        meta: { user: req.user._id, receiver: value.receiverId }
      });

      res.json({ success: true, message: msg });

    } catch (err) {
      console.error("Message send error:", err);
      res.status(500).json({ error: "Failed to send message" });
    }
  }
);

module.exports = router;
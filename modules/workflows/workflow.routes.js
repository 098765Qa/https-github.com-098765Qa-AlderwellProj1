// backend/modules/workflows/workflow.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

// ✅ Correct modular imports
const ComplianceWorkflow = require("./workflow.model");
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
const wfLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many workflow requests"
});

const wfSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 15,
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
const workflowSchema = Joi.object({
  name: Joi.string().max(200).required(),
  steps: Joi.array()
    .items(
      Joi.object({
        title: Joi.string().required(),
        description: Joi.string().allow(""),
        required: Joi.boolean().default(false)
      })
    )
    .min(1)
    .required()
});

// -----------------------------
// GET ALL WORKFLOWS
// -----------------------------
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  wfLimiter,
  wfSlowdown,
  async (req, res) => {
    try {
      const workflows = await ComplianceWorkflow.find().lean();
      res.json({ success: true, workflows });
    } catch (err) {
      res.status(500).json({ error: "Failed to load workflows" });
    }
  }
);

// -----------------------------
// CREATE WORKFLOW
// -----------------------------
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  wfLimiter,
  wfSlowdown,
  async (req, res) => {
    try {
      const { error, value } = workflowSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const workflow = await ComplianceWorkflow.create(value);

      await Activity.create({
        message: "Workflow created",
        type: "workflow-create",
        meta: { user: req.user._id, workflowId: workflow._id }
      });

      res.json({ success: true, workflow });
    } catch (err) {
      res.status(500).json({ error: "Failed to create workflow" });
    }
  }
);

module.exports = router;
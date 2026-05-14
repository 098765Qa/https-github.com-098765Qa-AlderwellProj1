// modules/marketing/campaign.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

// ✔ Correct model paths (marketing module only)
const Campaign = require("./campaign.model");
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
const campaignLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  message: "Too many campaign requests"
});

const campaignSlowdown = slowDown({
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
const campaignCreateSchema = Joi.object({
  name: Joi.string().max(200).required(),
  product: Joi.string().max(200).required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().min(Joi.ref("startDate")).required(),
  budget: Joi.number().min(0).optional(),
  status: Joi.string()
    .valid("Planned", "Active", "Completed", "Archived")
    .default("Planned")
});

const campaignUpdateSchema = Joi.object({
  name: Joi.string().max(200).optional(),
  product: Joi.string().max(200).optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  budget: Joi.number().min(0).optional(),
  status: Joi.string()
    .valid("Planned", "Active", "Completed", "Archived")
    .optional()
}).min(1);

// -----------------------------
// GET ALL CAMPAIGNS (ADMIN)
// -----------------------------
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  campaignLimiter,
  campaignSlowdown,
  async (req, res) => {
    try {
      const campaigns = await Campaign.find().lean();
      res.json({ success: true, campaigns });
    } catch (err) {
      res.status(500).json({ error: "Failed to load campaigns" });
    }
  }
);

// -----------------------------
// CREATE CAMPAIGN (ADMIN)
// -----------------------------
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  campaignLimiter,
  campaignSlowdown,
  async (req, res) => {
    try {
      const { error, value } = campaignCreateSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const campaign = await Campaign.create(value);

      await Activity.create({
        message: "Campaign created",
        type: "campaign-create",
        meta: { user: req.user._id, campaignId: campaign._id }
      });

      res.json({ success: true, campaign });
    } catch (err) {
      res.status(500).json({ error: "Failed to create campaign" });
    }
  }
);

// -----------------------------
// UPDATE CAMPAIGN (ADMIN)
// -----------------------------
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  campaignLimiter,
  campaignSlowdown,
  async (req, res) => {
    try {
      const { error, value } = campaignUpdateSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.details.map((d) => d.message)
        });
      }

      const campaign = await Campaign.findByIdAndUpdate(
        req.params.id,
        value,
        { new: true }
      );

      if (!campaign) {
        return res.status(404).json({ error: "Campaign not found" });
      }

      await Activity.create({
        message: "Campaign updated",
        type: "campaign-update",
        meta: { user: req.user._id, campaignId: campaign._id }
      });

      res.json({ success: true, campaign });
    } catch (err) {
      res.status(500).json({ error: "Failed to update campaign" });
    }
  }
);

// -----------------------------
// ARCHIVE CAMPAIGN (ADMIN)
// -----------------------------
router.post(
  "/:id/archive",
  requireAuth,
  requireRole("admin"),
  campaignLimiter,
  campaignSlowdown,
  async (req, res) => {
    try {
      const campaign = await Campaign.findByIdAndUpdate(
        req.params.id,
        { status: "Archived" },
        { new: true }
      );

      if (!campaign) {
        return res.status(404).json({ error: "Campaign not found" });
      }

      await Activity.create({
        message: "Campaign archived",
        type: "campaign-archive",
        meta: { user: req.user._id, campaignId: campaign._id }
      });

      res.json({ success: true, campaign });
    } catch (err) {
      res.status(500).json({ error: "Failed to archive campaign" });
    }
  }
);

module.exports = router;

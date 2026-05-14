const express = require("express");
const router = express.Router();
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");

const AuditLog = require("./audit.model");

// Validation schema
const auditQuerySchema = Joi.object({
  type: Joi.string().optional(),
  userId: Joi.string().optional(),
  limit: Joi.number().min(1).max(200).optional()
});

// LIST AUDIT LOGS (API)
router.get("/", mongoSanitize(), xss(), async (req, res) => {
  try {
    const { error, value } = auditQuerySchema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        error: "Validation failed",
        details: error.details.map((d) => d.message)
      });
    }

    const filter = {};
    if (value.type) filter.action = value.type;
    if (value.userId) filter["actor.id"] = value.userId;

    const limit = value.limit || 50;

    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json({ success: true, logs });
  } catch (err) {
    console.error("Audit Log Error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
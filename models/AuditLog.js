// backend/modules/audit/audit.model.js
const mongoose = require("mongoose");

const AuditSchema = new mongoose.Schema(
  {
    actor: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      role: String,
      ip: String,
      userAgent: String
    },
    action: { type: String, required: true },
    category: { type: String, required: true },
    meta: { type: Object, default: {} },
    timestamp: { type: Date, default: Date.now }
  },
  { timestamps: false }
);

module.exports =
  mongoose.models.Audit || mongoose.model("Audit", AuditSchema);
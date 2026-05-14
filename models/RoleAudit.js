const mongoose = require("mongoose");

const RoleAuditSchema = new mongoose.Schema({
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true },
  actor: { type: String, required: true }, // who made the change
  action: { type: String, required: true }, // e.g. "updated role"
  details: { type: Object, required: true }, // before/after snapshot
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model("RoleAudit", RoleAuditSchema);

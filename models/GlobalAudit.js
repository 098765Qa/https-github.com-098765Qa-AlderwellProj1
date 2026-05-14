const mongoose = require("mongoose");

const GlobalAuditSchema = new mongoose.Schema({
  actor: {
    email: String,
    role: String
  },
  action: String,
  meta: Object,
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model("GlobalAudit", GlobalAuditSchema);

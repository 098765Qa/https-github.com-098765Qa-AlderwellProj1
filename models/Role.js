// backend/models/Role.js
const mongoose = require("mongoose");

const PermissionSchema = new mongoose.Schema({
  key: { type: String, required: true },
  label: { type: String, required: true },
  enabled: { type: Boolean, default: false },
});

const RoleSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  permissions: [PermissionSchema],
});

module.exports = mongoose.model("Role", RoleSchema);
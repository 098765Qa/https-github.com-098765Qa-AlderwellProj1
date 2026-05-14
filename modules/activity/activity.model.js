// backend/modules/activity/activity.model.js

const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    type: { type: String, required: true }, // e.g. "register", "login", "invite"
    meta: { type: Object, default: {} },    // flexible metadata
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Activity", ActivitySchema);
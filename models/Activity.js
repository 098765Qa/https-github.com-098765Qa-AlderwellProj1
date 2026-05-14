const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true
    },

    actor: {
      type: String,
      required: true
    },

    // ⭐ NEW: clean activity categories
    category: {
      type: String,
      enum: ["user", "system", "error", "request"],
      default: "system"
    },

    // ⭐ Your existing meta stays
    meta: {
      type: Object,
      default: {}
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);

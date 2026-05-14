const mongoose = require("mongoose");

// ---------------------------------------------
// FOLLOW-UP SUBDOCUMENT
// ---------------------------------------------
const FollowUpSchema = new mongoose.Schema({
  note: { type: String, required: true },
  date: { type: Date, default: Date.now },
});

// ---------------------------------------------
// VISIT SCHEMA
// ---------------------------------------------
const VisitSchema = new mongoose.Schema(
  {
    repId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    clientName: {
      type: String,
      required: true,
    },

    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      default: null,
    },

    status: {
      type: String,
      enum: ["Pending", "Completed", "Cancelled", "Follow-Up Required"],
      default: "Pending",
    },

    notes: {
      type: String,
      default: "",
    },

    followUps: [FollowUpSchema],
  },
  { timestamps: true }
);

// ---------------------------------------------
// EXPORT MODEL
// ---------------------------------------------
module.exports = mongoose.model("Visit", VisitSchema);
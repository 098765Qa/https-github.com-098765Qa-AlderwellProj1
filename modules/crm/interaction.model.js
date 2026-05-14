const mongoose = require("mongoose");

const InteractionSchema = new mongoose.Schema(
  {
    customer: { type: String, required: true },
    type: {
      type: String,
      enum: ["sale", "visit", "followup"],
      required: true
    },
    assignedTo: { type: String },
    status: {
      type: String,
      enum: ["pending", "completed", "overdue"],
      default: "pending"
    },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null },
    amount: { type: Number, default: 0 }, // for sales
    notes: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Interaction", InteractionSchema);

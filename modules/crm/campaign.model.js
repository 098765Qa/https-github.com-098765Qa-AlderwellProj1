const mongoose = require("mongoose");

const CampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    product: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["active", "completed", "archived"],
      default: "active"
    },
    description: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Campaign", CampaignSchema);

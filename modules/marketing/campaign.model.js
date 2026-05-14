const mongoose = require("mongoose");

const CampaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 200 },
    product: { type: String, required: true, maxlength: 200 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    budget: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Planned", "Active", "Completed", "Archived"],
      default: "Planned"
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.MarketingCampaign ||
  mongoose.model("MarketingCampaign", CampaignSchema);

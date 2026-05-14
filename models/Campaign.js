const mongoose = require('mongoose');

const CampaignSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  description: {
    type: String,
    default: ''
  },

  product: {
    type: String,
    default: ''
  },

  startDate: {
    type: Date,
    required: true
  },

  endDate: {
    type: Date,
    required: true
  },

  status: {
    type: String,
    enum: ["active", "completed", "archived"],
    default: "active"
  },

  totalInteractions: {
    type: Number,
    default: 0
  },

  conversions: {
    type: Number,
    default: 0
  },

  createdBy: {
    type: String,
    required: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  },

  // ⭐ TIMELINE FIELD (required for your router)
  timeline: [
    {
      action: String,
      message: String,
      date: { type: Date, default: Date.now }
    }
  ],

  // ⭐ ACTIVITY LOG FIELD (required for your router)
  activityLog: [
    {
      user: String,
      action: String,
      field: String,
      oldValue: String,
      newValue: String,
      date: { type: Date, default: Date.now }
    }
  ]
});

module.exports =
  mongoose.models.Campaign ||
  mongoose.model('Campaign', CampaignSchema);

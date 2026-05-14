const mongoose = require("mongoose");

const CrmVisitSchema = new mongoose.Schema(
  {
    location: { type: String, required: true },
    purpose: { type: String, required: true },
    notes: { type: String },
    outcome: { type: String },
    visitDate: { type: Date, default: Date.now },
    nextFollowUp: { type: Date },
    assignedTo: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("CrmVisit", CrmVisitSchema);

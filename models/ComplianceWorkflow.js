const mongoose = require("mongoose");

const ComplianceWorkflowSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ["Draft", "In Review", "Approved"],
      default: "Draft"
    },
    owner: { type: String },
    lastUpdatedBy: { type: String },
    steps: [
      {
        label: String,
        completed: { type: Boolean, default: false }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("ComplianceWorkflow", ComplianceWorkflowSchema);
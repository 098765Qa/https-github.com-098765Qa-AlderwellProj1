// backend/modules/workflows/workflow.model.js
const mongoose = require("mongoose");

const WorkflowSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    steps: [
      {
        title: String,
        description: String,
        required: Boolean
      }
    ]
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.ComplianceWorkflow ||
  mongoose.model("ComplianceWorkflow", WorkflowSchema);
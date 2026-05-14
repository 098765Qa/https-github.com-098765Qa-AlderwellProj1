const mongoose = require("mongoose");

const DocumentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    filePath: { type: String, required: true },
    fileType: { type: String },
    uploadedBy: { type: String },
    status: {
      type: String,
      enum: ["Draft", "In Review", "Approved"],
      default: "Draft"
    },
    workflowId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ComplianceWorkflow"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Document", DocumentSchema);
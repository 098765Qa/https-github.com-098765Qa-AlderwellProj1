// backend/modules/documents/document.model.js
const mongoose = require("mongoose");

const DocumentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    filePath: { type: String, required: true },
    fileType: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workflowId: { type: mongoose.Schema.Types.ObjectId, ref: "ComplianceWorkflow", default: null }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Document || mongoose.model("Document", DocumentSchema);
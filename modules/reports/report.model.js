// backend/modules/reports/report.model.js
const mongoose = require("mongoose");

const ReportSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["visits", "sales", "tasks", "custom"]
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    dateRange: {
      start: { type: Date, required: true },
      end: { type: Date, required: true }
    },
    filePath: {
      type: String,
      required: false
    },
    meta: {
      type: Object,
      default: {}
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Report || mongoose.model("Report", ReportSchema);
const mongoose = require("mongoose");

const CrmFollowUpSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    reason: { type: String, required: true },
    dueDate: { type: Date, required: true },
    assignedTo: { type: String, required: true },
    status: {
      type: String,
      enum: ["Pending", "Completed", "Overdue"],
      default: "Pending"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("CrmFollowUp", CrmFollowUpSchema);

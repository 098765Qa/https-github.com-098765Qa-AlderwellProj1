const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema(
  {
    staffId: { type: String, required: true },
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, maxlength: 2000 },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending"
    },
    dueDate: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", TaskSchema);
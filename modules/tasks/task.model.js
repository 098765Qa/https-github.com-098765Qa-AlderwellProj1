// backend/modules/tasks/task.model.js
const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, maxlength: 2000, default: "" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dueDate: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Task || mongoose.model("Task", TaskSchema);
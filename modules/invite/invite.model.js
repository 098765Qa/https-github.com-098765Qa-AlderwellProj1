const mongoose = require("mongoose");

const InviteSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },

    role: {
      type: String,
      enum: ["admin", "staff", "manager", "marketing"],
      required: true
    },

    used: { type: Boolean, default: false },

    usedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

// ⭐ SAFE EXPORT — prevents OverwriteModelError
module.exports =
  mongoose.models.Invite || mongoose.model("Invite", InviteSchema);
const mongoose = require("mongoose");

const InviteSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    role: {
      type: String,
      enum: ["staff", "admin"],
      default: "staff",
      required: true
    },

    email: {
      type: String,
      default: null
    },

    used: {
      type: Boolean,
      default: false
    },

    usedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Auto-expire invites (MongoDB TTL index)
InviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports =
  mongoose.models.Invite || mongoose.model("Invite", InviteSchema);
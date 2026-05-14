const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["admin", "staff", "manager", "viewer"],
      default: "staff"
    },

    active: {
      type: Boolean,
      default: true
    },

    phone: {
      type: String,
      default: ""
    },

    department: {
      type: String,
      default: ""
    },

    lastLogin: {
      type: Date
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.User || mongoose.model("User", UserSchema);

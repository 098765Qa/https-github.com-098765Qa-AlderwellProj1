// modules/admin/users/users.model.js
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      minlength: 12, // strong password requirement
    },

    role: {
      type: String,
      enum: ["admin", "staff"],
      default: "staff",
    },

    active: {
      type: Boolean,
      default: false, // user becomes active only after completing invite
    },

    // Invite-only onboarding fields
    inviteToken: String,
    inviteExpires: Date,

    // Optional MFA fields (future use)
    mfaCode: String,
    mfaExpires: Date,
  },
  { timestamps: true }
);

// ------------------------------------------------------
// HASH PASSWORD IF MODIFIED
// ------------------------------------------------------
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// ------------------------------------------------------
// COMPARE PASSWORD
// ------------------------------------------------------
userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// ------------------------------------------------------
// ACTIVATE USER
// ------------------------------------------------------
userSchema.methods.activate = function () {
  this.active = true;
  return this.save();
};

// ------------------------------------------------------
// DEACTIVATE USER
// ------------------------------------------------------
userSchema.methods.deactivate = function () {
  this.active = false;
  return this.save();
};

// ------------------------------------------------------
// EXPORT MODEL
// ------------------------------------------------------
module.exports =
  mongoose.models.User || mongoose.model("User", userSchema);

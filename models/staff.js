// backend/models/Staff.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: "staff" },
    inviteCodeUsed: { type: String },
  },
  { timestamps: true }
);

staffSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

const Staff = mongoose.model("Staff", staffSchema);
module.exports = Staff;
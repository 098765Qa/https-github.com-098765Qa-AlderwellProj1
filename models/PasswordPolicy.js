const mongoose = require("mongoose");

const PasswordPolicySchema = new mongoose.Schema({
  minLength: Number,
  requireUppercase: Boolean,
  requireNumbers: Boolean,
  requireSpecial: Boolean,
  expiryDays: Number,
  preventReuse: Boolean
});

module.exports = mongoose.model("PasswordPolicy", PasswordPolicySchema);

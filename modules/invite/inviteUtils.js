const crypto = require("crypto");

function generateInviteCode() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

function getInviteExpiry(days = 7) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

module.exports = {
  generateInviteCode,
  getInviteExpiry
};
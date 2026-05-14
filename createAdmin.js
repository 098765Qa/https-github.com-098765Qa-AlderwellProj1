require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // STRONG ADMIN PASSWORD
  const strongPassword = "Alderwell!Secure#2026";

  // HASH THE PASSWORD
  const hashed = await bcrypt.hash(strongPassword, 12);

  // CREATE OR UPDATE ADMIN USER
  await User.updateOne(
    { email: "admin@alderwell.com" },
    {
      $set: {
        email: "admin@alderwell.com",
        password: hashed,
        role: "admin",
        active: true
      }
    },
    { upsert: true }
  );

  console.log("Admin user ready");
  process.exit();
})();

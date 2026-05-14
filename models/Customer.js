const mongoose = require("mongoose");

const CustomerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: String,
    email: String,
    address: String,
    dob: Date,
    nhsNumber: String,

    // ⭐ Notes: multiple notes with timestamps
    notes: [
      {
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ],

    // ⭐ Flags: label + colour (red, orange, blue, green)
    flags: [
      {
        label: { type: String, required: true },
        color: { type: String, default: "red" }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Customer", CustomerSchema);

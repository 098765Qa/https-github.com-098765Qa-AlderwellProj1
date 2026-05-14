const mongoose = require("mongoose");

const CrmSaleSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    product: { type: String, required: true },
    quantity: { type: Number, required: true },
    amount: { type: Number, required: true },
    salesRep: { type: String, required: true },
    status: { type: String, enum: ["Completed", "Pending"], default: "Pending" },
    date: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model("CrmSale", CrmSaleSchema);

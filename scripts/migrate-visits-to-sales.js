// backend/scripts/migrate-visits-to-sales.js

const mongoose = require("mongoose");
require("dotenv").config();

// Load the Sales model from your backend
const Sales = require("../modules/sales/sales.model");

async function migrate() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);

    // Access the old visits collection directly
    const Visit = mongoose.connection.collection("visits");

    console.log("Fetching visits...");
    const visits = await Visit.find({}).toArray();

    console.log(`Found ${visits.length} visits.`);

    if (visits.length === 0) {
      console.log("No visits to migrate.");
      process.exit(0);
    }

    // Convert visits → sales schema
    const salesDocs = visits.map(v => ({
      repId: new mongoose.Types.ObjectId(v.staffId),   // Convert staffId → ObjectId
      clientName: v.clientName,
      type: "visit",
      status: v.outcome === "Pending" ? "planned" : "completed",
      amount: 0,
      notes: v.notes || "",
      date: v.createdAt,
      campaignId: null,
      followUpDate: null
    }));

    console.log("Inserting into sales collection...");
    await Sales.insertMany(salesDocs);

    console.log("Migration complete!");
    process.exit(0);

  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
}

migrate();
// modules/admin/reports.js
const express = require("express");
const router = express.Router();
const Campaign = require("../../models/Campaign");
const PDFDocument = require("pdfkit");

// -------------------------------------------------------------
// Helper: build date filter
// -------------------------------------------------------------
function buildDateFilter(range) {
  if (!range) return {};

  const now = new Date();
  let from = null;

  if (range === "last7") {
    from = new Date(now);
    from.setDate(now.getDate() - 7);
  } else if (range === "last30") {
    from = new Date(now);
    from.setDate(now.getDate() - 30);
  } else if (range === "thisMonth") {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  if (!from) return {};
  return { createdAt: { $gte: from, $lte: now } };
}

// -------------------------------------------------------------
// 1️⃣ Campaign Performance Report
// -------------------------------------------------------------
async function getCampaignReport(range) {
  const dateFilter = buildDateFilter(range);
  const campaigns = await Campaign.find(dateFilter).lean();

  return campaigns.map(c => ({
    name: c.name,
    product: c.product,
    status: c.status,
    startDate: c.startDate,
    endDate: c.endDate,
    totalInteractions: c.totalInteractions,
    conversions: c.conversions,
    conversionRate:
      c.totalInteractions > 0
        ? ((c.conversions / c.totalInteractions) * 100).toFixed(1)
        : "0.0",
    createdBy: c.createdBy,
    createdAt: c.createdAt
  }));
}

// -------------------------------------------------------------
// 2️⃣ Sales Activity Report
// -------------------------------------------------------------
async function getSalesReport(range) {
  const dateFilter = buildDateFilter(range);
  const campaigns = await Campaign.find(dateFilter).lean();

  return campaigns.map(c => ({
    campaign: c.name,
    product: c.product,
    conversions: c.conversions,
    totalInteractions: c.totalInteractions,
    conversionRate:
      c.totalInteractions > 0
        ? ((c.conversions / c.totalInteractions) * 100).toFixed(1)
        : "0.0",
    createdAt: c.createdAt
  }));
}

// -------------------------------------------------------------
// 3️⃣ Product Performance Report
// -------------------------------------------------------------
async function getProductReport(range) {
  const dateFilter = buildDateFilter(range);
  const campaigns = await Campaign.find(dateFilter).lean();

  const grouped = {};

  campaigns.forEach(c => {
    if (!grouped[c.product]) {
      grouped[c.product] = {
        product: c.product,
        totalCampaigns: 0,
        totalInteractions: 0,
        conversions: 0
      };
    }

    grouped[c.product].totalCampaigns++;
    grouped[c.product].totalInteractions += c.totalInteractions;
    grouped[c.product].conversions += c.conversions;
  });

  return Object.values(grouped).map(p => ({
    product: p.product,
    totalCampaigns: p.totalCampaigns,
    totalInteractions: p.totalInteractions,
    conversions: p.conversions,
    conversionRate:
      p.totalInteractions > 0
        ? ((p.conversions / p.totalInteractions) * 100).toFixed(1)
        : "0.0"
  }));
}

// -------------------------------------------------------------
// 4️⃣ Conversion Summary Report
// -------------------------------------------------------------
async function getConversionSummary(range) {
  const dateFilter = buildDateFilter(range);
  const campaigns = await Campaign.find(dateFilter).lean();

  return campaigns.map(c => ({
    campaign: c.name,
    interactions: c.totalInteractions,
    conversions: c.conversions,
    conversionRate:
      c.totalInteractions > 0
        ? ((c.conversions / c.totalInteractions) * 100).toFixed(1)
        : "0.0"
  }));
}

// -------------------------------------------------------------
// MAIN REPORT ROUTE
// -------------------------------------------------------------
router.get("/", async (req, res) => {
  const type = req.query.type || "campaign";
  const range = req.query.range || "last7";

  let reportData = null;

  if (type === "campaign") reportData = await getCampaignReport(range);
  if (type === "sales") reportData = await getSalesReport(range);
  if (type === "product") reportData = await getProductReport(range);
  if (type === "conversion") reportData = await getConversionSummary(range);

  res.render("admin/reports/dashboard", {
    title: "Reports Dashboard",
    active: "reports",

    // ⭐ REQUIRED FOR HEADER + NAV
    user: req.session.user,

    csrfToken: req.csrfToken(),
    reportType: type,
    range,
    reportData
  });
});

// -------------------------------------------------------------
// CSV EXPORT
// -------------------------------------------------------------
router.get("/csv", async (req, res) => {
  const type = req.query.type;
  const range = req.query.range;

  let data = [];

  if (type === "campaign") data = await getCampaignReport(range);
  if (type === "sales") data = await getSalesReport(range);
  if (type === "product") data = await getProductReport(range);
  if (type === "conversion") data = await getConversionSummary(range);

  res.setHeader("Content-Type", "text/csv");
  res.attachment(`${type}-report.csv`);
  res.send(
    Object.keys(data[0] || {}).join(",") +
      "\n" +
      data.map(row => Object.values(row).join(",")).join("\n")
  );
});

// -------------------------------------------------------------
// PDF EXPORT
// -------------------------------------------------------------
router.get("/pdf", async (req, res) => {
  const type = req.query.type;
  const range = req.query.range;

  let data = [];

  if (type === "campaign") data = await getCampaignReport(range);
  if (type === "sales") data = await getSalesReport(range);
  if (type === "product") data = await getProductReport(range);
  if (type === "conversion") data = await getConversionSummary(range);

  const pdf = new PDFDocument({ margin: 40 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${type}-report.pdf`);

  pdf.pipe(res);

  pdf.fontSize(20).text(`${type.toUpperCase()} REPORT`, { underline: true });
  pdf.moveDown();

  data.forEach(item => {
    Object.keys(item).forEach(key => {
      pdf.fontSize(12).text(`${key}: ${item[key]}`);
    });
    pdf.moveDown();
  });

  pdf.end();
});

module.exports = router;

const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");
const { Parser } = require("json2csv");
const ejs = require("ejs");
const puppeteer = require("puppeteer");

// MODELS
const Visit = require("../visits/visit.model");
const Campaign = require("../marketing/campaign.model");

const Activity = require("../activity/activity.model");

// -----------------------------
// AUTH + ROLE MIDDLEWARE
// -----------------------------
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

// -----------------------------
// RATE LIMIT + SLOWDOWN
// -----------------------------
const reportLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many report requests"
});

const reportSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 10,
  delayMs: 300
});

// -----------------------------
// SANITIZATION
// -----------------------------
router.use(mongoSanitize());
router.use(xss());

// -----------------------------
// VALIDATION
// -----------------------------
const dateRangeSchema = Joi.object({
  start: Joi.date().required(),
  end: Joi.date().required()
});


// ======================================================
// 1. PREVIEW ENDPOINTS
// ======================================================

// SALES PREVIEW
router.get("/sales/data", requireAuth, async (req, res) => {
  try {
    const visits = await Visit.find()
      .populate("staffId", "name")
      .populate("clientId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const rows = visits.map(v => ({
      date: v.createdAt,
      staff: v.staffId?.name,
      clientName: v.clientId?.name,
      visitType: v.visitType,
      outcome: v.outcome
    }));

    res.json({ success: true, rows });
  } catch (err) {
    res.json({ success: false });
  }
});

// CAMPAIGN PREVIEW
router.get("/campaigns/data", requireAuth, async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ startDate: -1 }).lean();

    const rows = campaigns.map(c => ({
      name: c.name,
      product: c.product,
      startDate: c.startDate,
      endDate: c.endDate,
      status: c.status
    }));

    res.json({ success: true, rows });
  } catch (err) {
    res.json({ success: false });
  }
});


// ======================================================
// 2. CSV EXPORTS
// ======================================================

// SALES CSV
router.get("/sales/csv", requireAuth, reportLimiter, reportSlowdown, async (req, res) => {
  try {
    const visits = await Visit.find()
      .populate("staffId", "name")
      .populate("clientId", "name")
      .lean();

    const data = visits.map(v => ({
      Date: v.createdAt,
      Staff: v.staffId?.name,
      Client: v.clientId?.name,
      Type: v.visitType,
      Outcome: v.outcome
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("sales-report.csv");
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate CSV" });
  }
});

// CAMPAIGNS CSV
router.get("/campaigns/csv", requireAuth, reportLimiter, reportSlowdown, async (req, res) => {
  try {
    const campaigns = await Campaign.find().lean();

    const data = campaigns.map(c => ({
      Name: c.name,
      Product: c.product,
      Start: c.startDate,
      End: c.endDate,
      Status: c.status
    }));

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("campaigns-report.csv");
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate CSV" });
  }
});


// ======================================================
// 3. PDF EXPORTS
// ======================================================

// SALES PDF
router.get("/sales/pdf", requireAuth, async (req, res) => {
  try {
    const visits = await Visit.find()
      .populate("staffId", "name")
      .populate("clientId", "name")
      .lean();

    const rows = visits.map(v => ({
      date: v.createdAt,
      staff: v.staffId?.name,
      clientName: v.clientId?.name,
      visitType: v.visitType,
      outcome: v.outcome
    }));

    const html = await ejs.renderFile("views/reports/sales-pdf.ejs", { rows });

    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html);

    const pdf = await page.pdf({ format: "A4" });
    await browser.close();

    res.contentType("application/pdf");
    res.send(pdf);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate PDF" });
  }
});

// CAMPAIGNS PDF
router.get("/campaigns/pdf", requireAuth, async (req, res) => {
  try {
    const campaigns = await Campaign.find().lean();

    const rows = campaigns.map(c => ({
      name: c.name,
      product: c.product,
      startDate: c.startDate,
      endDate: c.endDate,
      status: c.status
    }));

    const html = await ejs.renderFile("views/reports/campaigns-pdf.ejs", { rows });

    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html);

    const pdf = await page.pdf({ format: "A4" });
    await browser.close();

    res.contentType("application/pdf");
    res.send(pdf);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate PDF" });
  }
});

module.exports = router;
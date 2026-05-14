const express = require("express");
const router = express.Router();

const Campaign = require("../../models/Campaign");

// ------------------------------------------------------
// LIST CAMPAIGNS (Search + Filter + Sort)
// ------------------------------------------------------
router.get("/", async (req, res) => {
  const { q, status, sort } = req.query;

  let filter = {};

  // SEARCH
  if (q && q.trim() !== "") {
    filter.name = { $regex: q.trim(), $options: "i" };
  }

  // STATUS FILTER
  if (status && status !== "") {
    filter.status = status;
  }

  // SORTING
  let sortOption = {};

  if (sort === "start_asc") sortOption.startDate = 1;
  if (sort === "start_desc") sortOption.startDate = -1;
  if (sort === "end_asc") sortOption.endDate = 1;
  if (sort === "end_desc") sortOption.endDate = -1;

  // FETCH CAMPAIGNS
  const campaigns = await Campaign.find(filter)
    .sort(sortOption)
    .lean();

  // INSIGHT BOX STATS
  const stats = {
    active: await Campaign.countDocuments({ status: "active" }),
    completed: await Campaign.countDocuments({ status: "completed" }),
    draft: await Campaign.countDocuments({ status: "draft" })
  };

  res.render("admin/campaigns/list", {
    title: "Campaigns",
    active: "campaigns",

    // ⭐ REQUIRED FOR HEADER
    user: req.session.user,

    campaigns,
    q: q || "",
    status: status || "",
    sort: sort || "",
    csrfToken: req.csrfToken(),
    stats
  });
});

// ------------------------------------------------------
// ADD CAMPAIGN (GET)
// ------------------------------------------------------
router.get("/add", (req, res) => {
  res.render("admin/campaigns/add", {
    title: "Add Campaign",
    active: "campaigns",

    // ⭐ REQUIRED FOR HEADER
    user: req.session.user,

    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// ADD CAMPAIGN (POST)
// ------------------------------------------------------
router.post("/add", async (req, res) => {
  const { name, description, product, startDate, endDate } = req.body;

  await Campaign.create({
    name,
    description,
    product,
    startDate,
    endDate,
    status: "active",

    // ⭐ FIXED — use session user
    createdBy: req.session.user?.name || "Admin",

    timeline: [
      {
        action: "created",
        message: "Campaign created",
        date: new Date()
      }
    ],
    activityLog: []
  });

  res.redirect("/admin/campaigns");
});

// ------------------------------------------------------
// EDIT CAMPAIGN (GET)
// ------------------------------------------------------
router.get("/:id/edit", async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).lean();

  res.render("admin/campaigns/edit", {
    title: "Edit Campaign",
    active: "campaigns",

    // ⭐ REQUIRED FOR HEADER
    user: req.session.user,

    campaign,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// EDIT CAMPAIGN (POST) + Activity Log + Timeline
// ------------------------------------------------------
router.post("/:id/edit", async (req, res) => {
  const { name, description, product, startDate, endDate, status } = req.body;

  const campaign = await Campaign.findById(req.params.id);

  campaign.activityLog = campaign.activityLog || [];
  campaign.timeline = campaign.timeline || [];

  const fields = { name, description, product, startDate, endDate, status };

  for (let key in fields) {
    if (campaign[key]?.toString() !== fields[key]?.toString()) {
      campaign.activityLog.push({
        user: req.session.user?.name || "Admin",
        action: "Updated field",
        field: key,
        oldValue: campaign[key],
        newValue: fields[key],
        date: new Date()
      });
    }
  }

  Object.assign(campaign, fields);

  campaign.timeline.push({
    action: "updated",
    message: "Campaign updated",
    date: new Date()
  });

  await campaign.save();

  res.redirect("/admin/campaigns/" + req.params.id);
});

// ------------------------------------------------------
// ARCHIVE CAMPAIGN + Timeline
// ------------------------------------------------------
router.post("/:id/archive", async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  campaign.status = "archived";

  campaign.timeline = campaign.timeline || [];
  campaign.timeline.push({
    action: "archived",
    message: "Campaign archived",
    date: new Date()
  });

  await campaign.save();

  res.redirect("/admin/campaigns/" + req.params.id);
});

// ------------------------------------------------------
// RESTORE CAMPAIGN + Timeline
// ------------------------------------------------------
router.post("/:id/restore", async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  campaign.status = "active";

  campaign.timeline = campaign.timeline || [];
  campaign.timeline.push({
    action: "restored",
    message: "Campaign restored",
    date: new Date()
  });

  await campaign.save();

  res.redirect("/admin/campaigns/" + req.params.id);
});

// ------------------------------------------------------
// VIEW CAMPAIGN DETAILS
// ------------------------------------------------------
router.get("/:id", async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).lean();

  res.render("admin/campaigns/view", {
    title: "Campaign Details",
    active: "campaigns",

    // ⭐ REQUIRED FOR HEADER
    user: req.session.user,

    campaign,
    csrfToken: req.csrfToken()
  });
});

module.exports = router;

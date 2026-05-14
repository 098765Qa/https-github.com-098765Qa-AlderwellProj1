// ---------------------------------------------
// REP VISITS ROUTES
// ---------------------------------------------
const express = require("express");
const router = express.Router();
const Visit = require("./visit.model");
const Activity = require("../activity/activity.model");
const { requireLogin } = require("../../middleware/auth");

// ---------------------------------------------
// GET: Rep visit list
// ---------------------------------------------
router.get("/", requireLogin, async (req, res) => {
  try {
    const visits = await Visit.find({ repId: req.user._id })
      .populate({ path: "campaignId", select: "name", options: { lean: true } })
      .sort({ createdAt: -1 })
      .lean();

    res.render("rep/visits", {
      layout: "layouts/main",
      user: req.user,
      visits: Array.isArray(visits) ? visits : [],
    });
  } catch (err) {
    console.error("Error loading rep visits:", err);
    res.status(500).send("Server error. Check logs for details.");
  }
});

// ---------------------------------------------
// GET: New visit form
// ---------------------------------------------
router.get("/new", requireLogin, (req, res) => {
  res.render("rep/visit-new", {
    layout: "layouts/main",
    user: req.user,
  });
});

// ---------------------------------------------
// POST: Create visit
// ---------------------------------------------
router.post("/create", requireLogin, async (req, res) => {
  try {
    const visit = await Visit.create({
      repId: req.user._id,
      clientName: req.body.clientName,
      campaignId: req.body.campaignId || null,
      notes: req.body.notes || "",
    });

    await Activity.create({
      message: "Visit logged",
      type: "visit-create",
      meta: { visitId: visit._id, rep: req.user._id },
    });

    res.redirect("/rep/visits");
  } catch (err) {
    console.error("Error creating visit:", err);
    res.status(500).send("Server error. Check logs for details.");
  }
});

// ---------------------------------------------
// GET: Visit details
// ---------------------------------------------
router.get("/:id", requireLogin, async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id)
      .populate({ path: "campaignId", select: "name", options: { lean: true } })
      .lean();

    if (!visit) return res.status(404).send("Visit not found");
    if (String(visit.repId) !== String(req.user._id))
      return res.status(403).send("Not allowed");

    res.render("rep/visit-details", {
      layout: "layouts/main",
      user: req.user,
      visit,
    });
  } catch (err) {
    console.error("Error loading visit details:", err);
    res.status(500).send("Server error. Check logs for details.");
  }
});

// ---------------------------------------------
// POST: Add follow-up
// ---------------------------------------------
router.post("/:id/followup", requireLogin, async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id);

    if (!visit) return res.status(404).send("Visit not found");
    if (String(visit.repId) !== String(req.user._id))
      return res.status(403).send("Not allowed");

    visit.followUps.push({ note: req.body.note });
    visit.status = "Follow-Up Required";
    await visit.save();

    await Activity.create({
      message: "Follow-up added",
      type: "followup-create",
      meta: { visitId: visit._id, rep: req.user._id },
    });

    res.redirect(`/rep/visits/${visit._id}`);
  } catch (err) {
    console.error("Error adding follow-up:", err);
    res.status(500).send("Server error. Check logs for details.");
  }
});

// ---------------------------------------------
// POST: Update status
// ---------------------------------------------
router.post("/:id/status", requireLogin, async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id);

    if (!visit) return res.status(404).send("Visit not found");
    if (String(visit.repId) !== String(req.user._id))
      return res.status(403).send("Not allowed");

    visit.status = req.body.status;
    await visit.save();

    await Activity.create({
      message: "Visit status updated",
      type: "visit-status",
      meta: { visitId: visit._id, rep: req.user._id, status: visit.status },
    });

    res.redirect(`/rep/visits/${visit._id}`);
  } catch (err) {
    console.error("Error updating status:", err);
    res.status(500).send("Server error. Check logs for details.");
  }
});

module.exports = router;
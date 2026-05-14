const express = require("express");
const router = express.Router();

// ⭐ Correct model paths based on your folder structure
const Visit = require("./visit.model");
const User = require("../users/users.model");

const { requireLogin, requireAdmin } = require("../../middleware/auth");

// ---------------------------------------------
// ADMIN: VIEW ALL VISITS
// ---------------------------------------------
router.get("/", requireLogin, requireAdmin, async (req, res) => {
  try {
    const filters = {
      repId: req.query.repId || "all",
      status: req.query.status || "all"
    };

    const query = {};

    if (filters.repId !== "all") {
      query.repId = filters.repId;
    }

    if (filters.status !== "all") {
      query.status = filters.status;
    }

    const visits = await Visit.find(query)
      .populate({ path: "repId", select: "name email" })
      .populate({ path: "campaignId", select: "name" })
      .sort({ createdAt: -1 })
      .lean();

    const reps = await User.find({ role: "sales" }).lean();

    res.render("admin/visits", {
      layout: "layouts/main",
      visits,
      reps,
      filters
    });

  } catch (err) {
    console.error("Error loading visits:", err);
    res.status(500).send("Server error");
  }
});

// ---------------------------------------------
// ADMIN: GET VISIT DETAILS (MODAL)
// ---------------------------------------------
router.get("/:id/details", requireLogin, requireAdmin, async (req, res) => {
  try {
    const visit = await Visit.findById(req.params.id)
      .populate({ path: "repId", select: "name email" })
      .populate({ path: "campaignId", select: "name" })
      .lean();

    if (!visit) {
      return res.status(404).json({ success: false, error: "Visit not found" });
    }

    return res.json({ success: true, visit });

  } catch (err) {
    console.error("Error fetching visit details:", err);
    return res.status(500).json({ success: false, error: "Server error" });
  }
});

module.exports = router;
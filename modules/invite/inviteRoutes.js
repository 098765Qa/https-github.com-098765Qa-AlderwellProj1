const express = require("express");
const router = express.Router();

const {
  createInvite,
  listInvites,
  deleteInvite,
  sendInviteEmail
} = require("./inviteController");

// Admin middleware
const { requireAdmin } = require("../../middleware/auth");

// User model (needed for the invites page)
const User = require("../../modules/users/users.model");

// -----------------------------------------------------
// PAGE: Invite Management (Admin Only)
// -----------------------------------------------------
router.get("/", requireAdmin, async (req, res) => {
  try {
    // Load all users (or filter if needed)
    const users = await User.find().lean();

    res.render("admin/invites", {
      layout: "layouts/main",
      user: req.user,
      users,
      csrfToken: req.csrfToken(),
      notifications: req.notifications || [],
      flash: req.flash()
    });

  } catch (err) {
    console.error("Error loading invites page:", err);

    // Safe fallback
    res.render("admin/invites", {
      layout: "layouts/main",
      user: req.user,
      users: [],
      csrfToken: req.csrfToken(),
      notifications: req.notifications || [],
      flash: req.flash()
    });
  }
});

// -----------------------------------------------------
// API ROUTES (Admin Only)
// -----------------------------------------------------

// List invites
router.get("/list", requireAdmin, listInvites);

// Create invite
router.post("/create", requireAdmin, createInvite);

// Delete invite
router.delete("/:id", requireAdmin, deleteInvite);

// Send invite email
router.post("/:id/send-email", requireAdmin, sendInviteEmail);

module.exports = router;
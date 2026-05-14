// modules/admin/users/users.routes.js
const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const User = require("./users.model.js");

const {
  requireLogin: requireAuth,
  requireAdmin
} = require("../../../middleware/auth");

// ------------------------------------------------------
// LIST USERS
// ------------------------------------------------------
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  const users = await User.find().lean();

  res.render("admin/users", {
    title: "Manage Users",
    active: "users",
    users,
    user: req.session.user,
    flash: {
      success: req.flash("success"),
      error: req.flash("error"),
      inviteLink: req.flash("inviteLink")
    },
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// DEACTIVATED USERS
// ------------------------------------------------------
router.get("/deactivated", requireAuth, requireAdmin, async (req, res) => {
  const users = await User.find({ active: false }).lean();

  res.render("admin/users-deactivated", {
    title: "Deactivated Users",
    active: "users",
    users,
    user: req.session.user,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// ADD USER (GET)
// ------------------------------------------------------
router.get("/new", requireAuth, requireAdmin, (req, res) => {
  res.render("admin/user-new", {
    title: "Invite New User",
    active: "users",
    user: req.session.user,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// ADD USER (POST) — MANUAL INVITE MODE
// ------------------------------------------------------
router.post("/new", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      req.flash("error", "Email already exists.");
      return res.redirect("/admin/users/new");
    }

    const inviteToken = crypto.randomBytes(32).toString("hex");
    const inviteExpires = Date.now() + 1000 * 60 * 60 * 24; // 24 hours

    await User.create({
      name,
      email,
      role,
      active: false,
      inviteToken,
      inviteExpires
    });

    const inviteLink = `${process.env.BASE_URL}/admin/invite-register?token=${inviteToken}`;

    req.flash("success", "Invite created!");
    req.flash("inviteLink", inviteLink);

    return res.redirect("/admin/users");

  } catch (err) {
    console.error("Invite error:", err);
    req.flash("error", "Could not create invite.");
    return res.redirect("/admin/users");
  }
});

// ------------------------------------------------------
// ALWAYS-VISIBLE INVITE LINK (AJAX FETCH)
// ------------------------------------------------------
router.get("/invite-link/:id", requireAuth, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.id).lean();

  if (!user || user.active) {
    return res.json({ error: "User not found or already active" });
  }

  const inviteLink = `${process.env.BASE_URL}/admin/invite-register?token=${user.inviteToken}`;

  return res.json({ inviteLink });
});

// ------------------------------------------------------
// RESEND INVITE — MANUAL MODE
// ------------------------------------------------------
router.post("/resend-invite/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/admin/users");
    }

    if (user.active) {
      req.flash("error", "User is already active.");
      return res.redirect("/admin/users");
    }

    const inviteToken = crypto.randomBytes(32).toString("hex");
    const inviteExpires = Date.now() + 1000 * 60 * 60 * 24;

    user.inviteToken = inviteToken;
    user.inviteExpires = inviteExpires;
    await user.save();

    const inviteLink = `${process.env.BASE_URL}/admin/invite-register?token=${inviteToken}`;

    req.flash("success", "Invite regenerated!");
    req.flash("inviteLink", inviteLink);

    return res.redirect("/admin/users");

  } catch (err) {
    console.error("Resend invite error:", err);
    req.flash("error", "Could not regenerate invite.");
    return res.redirect("/admin/users");
  }
});

// ------------------------------------------------------
// INVITE REGISTER (GET)
// ------------------------------------------------------
router.get("/invite-register", async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.render("admin/invite-register-error", {
      title: "Invalid Invite",
      message: "Missing invite token."
    });
  }

  const user = await User.findOne({
    inviteToken: token,
    inviteExpires: { $gt: Date.now() }
  }).lean();

  if (!user) {
    return res.render("admin/invite-register-error", {
      title: "Invalid Invite",
      message: "This invite link is invalid or expired."
    });
  }

  res.render("admin/invite-register", {
    title: "Complete Registration",
    email: user.email,
    token,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// INVITE REGISTER (POST)
// ------------------------------------------------------
router.post("/invite-register", async (req, res) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    inviteToken: token,
    inviteExpires: { $gt: Date.now() }
  });

  if (!user) {
    return res.render("admin/invite-register-error", {
      title: "Invalid Invite",
      message: "This invite link is invalid or expired."
    });
  }

  user.password = password;
  user.active = true;
  user.inviteToken = undefined;
  user.inviteExpires = undefined;

  await user.save();

  res.render("admin/invite-register-success", {
    title: "Registration Complete",
    email: user.email
  });
});

// ------------------------------------------------------
// EDIT USER (GET)
// ------------------------------------------------------
router.get("/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  const userToEdit = await User.findById(req.params.id).lean();

  if (!userToEdit) {
    return res.status(404).send("User not found");
  }

  res.render("admin/user-edit", {
    title: "Edit User",
    active: "users",
    userToEdit,
    user: req.session.user,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// EDIT USER (POST)
// ------------------------------------------------------
router.post("/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  const { name, email, role, password } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).send("User not found");

  user.name = name;
  user.email = email;
  user.role = role;

  if (password) {
    user.password = password; // hashed by model pre-save
  }

  await user.save();

  res.redirect("/admin/users");
});

// ------------------------------------------------------
// ACTIVATE USER
// ------------------------------------------------------
router.post("/activate/:id", requireAuth, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) return res.status(404).send("User not found");

  await user.activate();

  res.redirect("/admin/users/deactivated");
});

// ------------------------------------------------------
// DEACTIVATE USER
// ------------------------------------------------------
router.post("/deactivate/:id", requireAuth, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) return res.status(404).send("User not found");

  await user.deactivate();

  res.redirect("/admin/users");
});

// ------------------------------------------------------
// DELETE USER
// ------------------------------------------------------
router.post("/delete/:id", requireAuth, requireAdmin, async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.redirect("/admin/users");
});

module.exports = router;

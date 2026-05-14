const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");

// ------------------------------------------------------
// CSRF TOKEN (GLOBAL VIEW ACCESS)
// ------------------------------------------------------
router.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken ? req.csrfToken() : null;
  next();
});

// ------------------------------------------------------
// MODELS
// ------------------------------------------------------

const User = require("./users/users.model.js");


const Role = require("../../models/Role");
const RoleAudit = require("../../models/RoleAudit");
const GlobalAudit = require("../../models/GlobalAudit");
const Activity = require("../../models/Activity");
const Document = require("../../models/Document");
const Task = require("../../models/Task");
const PasswordPolicy = require("../../models/PasswordPolicy");
const Workflow = require("../../models/Workflow");
const Message = require("../../models/Message");
const Interaction = require("../../models/Interaction");
const Customer = require("../../models/Customer");
const Campaign = require("../../models/Campaign");

// ------------------------------------------------------
// MIDDLEWARE
// ------------------------------------------------------
const {
  requireLogin: requireAuth,
  requireAdmin
} = require("../../middleware/auth");

// ------------------------------------------------------
// SERVICES
// ------------------------------------------------------
const {
  getUserPendingTasks,
  countUserPendingTasks
} = require("./tasks/taskService");

const { getDashboardStats } = require("./stats/statsService");
// ------------------------------------------------------
// LOGIN PAGE (SECURE)
// ------------------------------------------------------
router.get("/login", (req, res) => {
  if (req.session?.user) {
    return res.redirect("/admin/dashboard");
  }

  res.render("auth/login", {
    flash: {
      error: req.flash("error"),
      success: req.flash("success")
    },
    oldEmail: req.flash("oldEmail")[0] || "",
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// LOGIN SUBMIT (SECURE + ACTIVE CHECK)
// ------------------------------------------------------
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      req.flash("error", "Invalid email or password");
      req.flash("oldEmail", email);
      return res.redirect("/admin/login");
    }

    if (!user.active) {
      req.flash("error", "Your account is not activated. Check your email for the invite link.");
      req.flash("oldEmail", email);
      return res.redirect("/admin/login");
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      req.flash("error", "Invalid email or password");
      req.flash("oldEmail", email);
      return res.redirect("/admin/login");
    }

    req.session.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name
    };

    return res.redirect("/admin/dashboard");

  } catch (err) {
    console.error("Login error:", err);
    req.flash("error", "Something went wrong");
    return res.redirect("/admin/login");
  }
});

// ------------------------------------------------------
// LOGOUT (SAFE + CLEAN)
// ------------------------------------------------------
router.post("/logout", (req, res) => {
  if (!req.session) {
    return res.redirect("/admin/login");
  }

  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.redirect("/admin/dashboard");
    }

    res.clearCookie("alderwell.sid");
    return res.redirect("/admin/login");
  });
});

// ------------------------------------------------------
// PUBLIC REGISTRATION DISABLED (INVITE ONLY)
// ------------------------------------------------------
// router.get("/register"...)
// router.post("/register"...)

// ------------------------------------------------------
// INVITE REGISTRATION PAGE
// ------------------------------------------------------
router.get("/invite-register", async (req, res) => {
  const token = req.query.token;

  const user = await User.findOne({
    inviteToken: token,
    inviteExpires: { $gt: Date.now() }
  });

  if (!user) {
    return res.status(400).render("auth/invite-register-error", {
      layout: "layouts/auth",
      message: "Invalid or expired invite link."
    });
  }

  res.render("auth/invite-register", {
    layout: "layouts/auth",
    email: user.email,
    token,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// INVITE REGISTRATION SUBMIT
// ------------------------------------------------------
router.post("/invite-register", async (req, res) => {
  const { token, password } = req.body;

  try {
    const user = await User.findOne({
      inviteToken: token,
      inviteExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).render("auth/invite-register-error", {
        layout: "layouts/auth",
        message: "Invalid or expired invite link."
      });
    }

    user.password = password;
    user.active = true;
    user.inviteToken = undefined;
    user.inviteExpires = undefined;

    await user.save();

    req.flash("success", "Your account is now active. Please log in.");
    res.redirect("/admin/login");

  } catch (err) {
    console.error("Invite register error:", err);
    return res.status(500).render("auth/invite-register-error", {
      layout: "layouts/auth",
      message: "Something went wrong. Please try again."
    });
  }
});






// ------------------------------------------------------
// EXECUTIVE DASHBOARD
// ------------------------------------------------------
router.get("/dashboard", requireAuth, async (req, res) => {
  try {
    const mongoose = require("mongoose");

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const interactionsToday = await Interaction.countDocuments({
      createdAt: { $gte: startOfToday }
    });

    const pendingFollowups = await Interaction.countDocuments({
      type: "followup",
      status: "pending"
    });

    const completedCount = await Interaction.countDocuments({ status: "completed" });
    const pendingCount = await Interaction.countDocuments({ status: "pending" });

    const overdueCount = await Interaction.countDocuments({
      status: "pending",
      dueDate: { $lt: new Date() }
    });

    const crmTrend = interactionsToday > 5 ? "Rising" : "Stable";

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const weeklySales = await Interaction.countDocuments({
      type: "sale",
      createdAt: { $gte: sevenDaysAgo }
    });

    const salesTrend = [];

    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);

      const start = new Date(day);
      start.setHours(0, 0, 0, 0);

      const end = new Date(day);
      end.setHours(23, 59, 59, 999);

      const count = await Interaction.countDocuments({
        type: "sale",
        createdAt: { $gte: start, $lt: end }
      });

      salesTrend.push(count);
    }

    const activeCampaigns = await Campaign.countDocuments({ status: "active" });
    const completedCampaigns = await Campaign.countDocuments({
      status: { $in: ["completed", "archived"] }
    });

    const totalInteractions = await Interaction.countDocuments();
    const totalSales = await Interaction.countDocuments({ type: "sale" });

    const conversionRate =
      totalInteractions > 0
        ? ((totalSales / totalInteractions) * 100).toFixed(1)
        : 0;

    const userCount = await User.countDocuments();

    const pendingTasks = await Task.find({
      status: { $in: ["pending", "in-progress"] }
    }).sort({ dueDate: 1 }).lean();

    const activities = await Activity.find({
      message: { $not: /GET|css|Frontend/ }
    })
      .sort({ createdAt: -1 })
      .limit(20);

    const auditToday = await GlobalAudit.countDocuments({
      timestamp: { $gte: startOfToday }
    });

    const stats = {
      crm: {
        interactionsToday,
        pendingFollowups,
        completedCount,
        pendingCount,
        overdueCount,
        trend: crmTrend
      },
      sales: {
        thisWeek: weeklySales,
        trend: salesTrend
      },
      campaign: {
        active: activeCampaigns,
        completed: completedCampaigns,
        conversionRate
      },
      userCount,
      pendingTasksCount: pendingTasks.length,
      auditToday
    };

    res.render("admin/dashboard", {
      title: "Dashboard",
      active: "dashboard",
      user: req.session.user,
      stats,
      activities,
      pendingTasks
    });

  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).render("error", {
      message: "Failed to load dashboard"
    });
  }
});






// ------------------------------------------------------
// USERS MODULE
// ------------------------------------------------------
router.use("/users", require("./users/users.routes"));


// ------------------------------------------------------
// ROLES — LIST
// ------------------------------------------------------
router.get("/roles", requireAuth, requireAdmin, async (req, res) => {
  try {
    const roles = await Role.find();

   res.render("admin/roles", {
  title: "Roles & Permissions",
  active: "roles",
  user: req.session.user,
  roles
});

  } catch (err) {
    console.error("Error loading roles:", err);
    res.status(500).render("error", { message: "Failed to load roles" });
  }
});

// ------------------------------------------------------
// ROLES — CREATE (GET)
// ------------------------------------------------------
router.get("/roles/new", requireAuth, requireAdmin, (req, res) => {
  res.render("admin/roles-new", {
    title: "Create New Role",
    active: "roles",
    user: req.session.user
  });
});

// ------------------------------------------------------
// ROLES — CREATE (POST)
// ------------------------------------------------------
router.post("/roles/new", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    const newRole = await Role.create({ name, description });

    await RoleAudit.create({
      roleId: newRole._id,
      actor: req.session.user.email,
      action: "Created Role",
      details: { name, description },
      timestamp: new Date()
    });

    await GlobalAudit.create({
      actor: { email: req.session.user.email, role: req.session.user.role },
      action: "role_created",
      meta: { name, description }
    });

    res.redirect("/admin/roles");

  } catch (err) {
    console.error("Error creating role:", err);
    res.status(500).render("error", { message: "Failed to create role" });
  }
});

// ------------------------------------------------------
// ROLES — EDIT (GET)
// ------------------------------------------------------
router.get("/roles/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).render("error", { message: "Role not found" });
    }

    res.render("admin/roles-edit", {
      title: "Edit Role",
      active: "roles",
      user: req.session.user,
      role,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading role:", err);
    res.status(500).render("error", { message: "Failed to load role" });
  }
});

// ------------------------------------------------------
// ROLES — EDIT (POST)
// ------------------------------------------------------
router.post("/roles/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    const oldRole = await Role.findById(req.params.id);

    await Role.findByIdAndUpdate(req.params.id, { name, description });

    await RoleAudit.create({
      roleId: req.params.id,
      actor: req.session.user.email,
      action: "Updated Role",
      details: {
        before: { name: oldRole.name, description: oldRole.description },
        after: { name, description }
      },
      timestamp: new Date()
    });

    await GlobalAudit.create({
      actor: { email: req.session.user.email, role: req.session.user.role },
      action: "role_updated",
      meta: {
        before: oldRole,
        after: { name, description }
      }
    });

    res.redirect("/admin/roles");

  } catch (err) {
    console.error("Error updating role:", err);
    res.status(500).render("error", { message: "Failed to update role" });
  }
});

// ------------------------------------------------------
// ROLES — DELETE
// ------------------------------------------------------
router.delete("/roles/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).render("error", { message: "Role not found" });
    }

    const protectedRoles = ["Admin", "Pharmacist"];
    if (protectedRoles.includes(role.name)) {
      req.flash("error", "This role cannot be deleted.");
      return res.redirect("/admin/roles");
    }

    await Role.findByIdAndDelete(req.params.id);

    await RoleAudit.create({
      roleId: req.params.id,
      actor: req.session.user.email,
      action: "Deleted Role",
      details: { name: role.name },
      timestamp: new Date()
    });

    await GlobalAudit.create({
      actor: { email: req.session.user.email, role: req.session.user.role },
      action: "role_deleted",
      meta: { name: role.name }
    });

    req.flash("success", "Role deleted successfully.");
    res.redirect("/admin/roles");

  } catch (err) {
    console.error("Error deleting role:", err);
    res.status(500).render("error", { message: "Failed to delete role" });
  }
});

// ------------------------------------------------------
// ROLES — AUDIT LOG
// ------------------------------------------------------
router.get("/roles/:id/audit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).render("error", { message: "Role not found" });
    }

    const logs = await RoleAudit.find({ roleId: req.params.id })
      .sort({ timestamp: -1 });

    res.render("admin/roles-audit", {
      title: "Role Audit Log",
      active: "roles",
      user: req.session.user,
      role,
      logs
    });

  } catch (err) {
    console.error("Error loading audit log:", err);
    res.status(500).render("error", { message: "Failed to load audit log" });
  }
});

// ------------------------------------------------------
// SYSTEM-WIDE AUDIT LOG
// ------------------------------------------------------
router.get("/audit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const filters = {
      user: req.query.user || "",
      action: req.query.action || "all",
      from: req.query.from || "",
      to: req.query.to || ""
    };

    const query = {};

    if (filters.user) {
      query["actor.email"] = { $regex: filters.user, $options: "i" };
    }

    if (filters.action !== "all") {
      query.action = filters.action;
    }

    if (filters.from || filters.to) {
      query.timestamp = {};
      if (filters.from) query.timestamp.$gte = new Date(filters.from);
      if (filters.to) query.timestamp.$lte = new Date(filters.to + "T23:59:59");
    }

    const logs = await GlobalAudit.find(query).sort({ timestamp: -1 });

    res.render("admin/audit", {
      title: "Audit Trail",
      active: "audit",
      user: req.session.user,
      filters,
      logs
    });

  } catch (err) {
    console.error("Error loading system audit log:", err);
    res.status(500).render("error", { message: "Failed to load audit log" });
  }
});

// ------------------------------------------------------
// SETTINGS
// ------------------------------------------------------
router.get("/settings", requireAuth, requireAdmin, (req, res) => {
  res.render("admin/settings", {
    title: "Admin Settings",
    active: "settings",
    user: req.session.user
  });
});

// ------------------------------------------------------
// PASSWORD POLICY
// ------------------------------------------------------
router.get("/security/password-policy", requireAuth, requireAdmin, async (req, res) => {
  try {
    const savedPolicy = await PasswordPolicy.findOne().lean();

    const policy = savedPolicy || {
      minLength: 8,
      requireUppercase: true,
      requireNumbers: true,
      requireSpecial: true,
      expiryDays: 90,
      preventReuse: true
    };

    res.render("admin/password-policy", {
      title: "Password Policy",
      active: "security",
      user: req.session.user,
      policy,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Password policy load error:", err);
    res.status(500).render("error", { message: "Failed to load password policy" });
  }
});

router.post("/security/password-policy", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      minLength,
      requireUppercase,
      requireNumbers,
      requireSpecial,
      expiryDays,
      preventReuse
    } = req.body;

    await PasswordPolicy.findOneAndUpdate(
      {},
      {
        minLength: Number(minLength),
        requireUppercase: requireUppercase === "true",
        requireNumbers: requireNumbers === "true",
        requireSpecial: requireSpecial === "true",
        expiryDays: Number(expiryDays),
        preventReuse: preventReuse === "true"
      },
      { upsert: true, new: true }
    );

    req.flash("success", "Password policy updated successfully.");
    res.redirect("/admin/security/password-policy");

  } catch (err) {
    console.error("Password policy save error:", err);
    res.status(500).render("error", { message: "Failed to save password policy" });
  }
});








// ------------------------------------------------------
// GLOBAL SEARCH
// ------------------------------------------------------
router.get("/search", requireAuth, async (req, res) => {
  const q = req.query.q?.trim() || "";

  if (!q) {
    return res.render("admin/search", {
      q,
      results: {},
      user: req.session.user,
      csrfToken: req.csrfToken()
    });
  }

  const results = {
    users: await User.find({ name: new RegExp(q, "i") }).limit(10),
    documents: await Document.find({ title: new RegExp(q, "i") }).limit(10),
    tasks: await Task.find({ title: new RegExp(q, "i") }).limit(10),
    workflows: await Workflow.find({ name: new RegExp(q, "i") }).limit(10),
    activities: await Activity.find({ message: new RegExp(q, "i") }).limit(10),
    messages: await Message.find({ subject: new RegExp(q, "i") }).limit(10)
  };

  res.render("admin/search", {
    q,
    results,
    user: req.session.user,
    csrfToken: req.csrfToken()
  });
});

// ------------------------------------------------------
// CRM DASHBOARD (REAL-WORLD STYLE)
// ------------------------------------------------------
router.get("/crm", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const query = req.query;
    const page = parseInt(query.page || "1", 10);
    const limit = 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (query.customer) {
      const matchingCustomers = await Customer.find({
        name: { $regex: query.customer, $options: "i" }
      }).select("_id");

      filter.customer = { $in: matchingCustomers.map(c => c._id) };
    }

    if (query.status) filter.status = query.status;
    if (query.type) filter.type = query.type;

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from);
      if (query.to) filter.createdAt.$lte = new Date(query.to + "T23:59:59");
    }

    const [interactions, totalCount] = await Promise.all([
      Interaction.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Interaction.countDocuments(filter)
    ]);

    const metrics = {
      totalInteractions: await Interaction.countDocuments(),
      pendingFollowUps: await Interaction.countDocuments({
        type: "followup",
        status: "pending"
      }),
      completedThisWeek: await Interaction.countDocuments({
        status: "completed",
        createdAt: {
          $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }),
      overdue: await Interaction.countDocuments({ status: "overdue" })
    };

    const hasMore = totalCount > skip + interactions.length;

    const interactionsWithNames = await Promise.all(
      interactions.map(async i => {
        const customer = await Customer.findById(i.customer).lean();
        const user = await User.findById(i.assignedTo).lean();

        return {
          ...i.toObject(),
          customerName: customer ? customer.name : "Unknown",
          assignedToName: user ? user.name : "Unassigned"
        };
      })
    );

    const customers = await Customer.find().lean();

    res.render("admin/crm", {
      title: "CRM",
      active: "crm",
      user: req.session.user,
      query,
      metrics,
      interactions: interactionsWithNames,
      customers,
      page,
      hasMore
    });

  } catch (err) {
    console.error("CRM error:", err);
    next(err);
  }
});

// ------------------------------------------------------
// CRM — ADD INTERACTION (POST)
// ------------------------------------------------------
router.post("/crm/interactions/add", requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      customer,
      phone,
      email,
      address,
      dob,
      nhsNumber,
      type,
      assignedTo,
      status,
      notes
    } = req.body;

    let existingCustomer = await Customer.findById(customer);

    if (!existingCustomer) {
      existingCustomer = await Customer.create({
        name: "Unknown",
        phone,
        email,
        address,
        dob,
        nhsNumber
      });
    }

    await Interaction.create({
      customer: existingCustomer._id,
      type,
      assignedTo,
      status,
      notes
    });

    res.redirect("/admin/crm");

  } catch (err) {
    console.error("Error saving interaction:", err);
    res.status(500).render("error", { message: "Failed to save interaction" });
  }
});

// ------------------------------------------------------
// CRM — ADD INTERACTION (GET)
// ------------------------------------------------------
router.get("/crm/interactions/add", requireAuth, requireAdmin, async (req, res) => {
  try {
    const customers = await Customer.find();
    const users = await User.find();

    res.render("admin/crm-interaction-add", {
      title: "Add Interaction",
      active: "crm",
      user: req.session.user,
      customers,
      users,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading interaction form:", err);
    res.status(500).render("error", { message: "Failed to load form" });
  }
});

// ------------------------------------------------------
// CRM — EDIT INTERACTION (GET)
// ------------------------------------------------------
router.get("/crm/interactions/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const interaction = await Interaction.findById(req.params.id);

    if (!interaction) {
      return res.status(404).render("error", { message: "Interaction not found" });
    }

    const customers = await Customer.find();
    const users = await User.find();

    res.render("admin/crm-interaction-edit", {
      title: "Edit Interaction",
      active: "crm",
      user: req.session.user,
      interaction,
      customers,
      users,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading interaction:", err);
    res.status(500).render("error", { message: "Failed to load interaction" });
  }
});

// ------------------------------------------------------
// CRM — EDIT INTERACTION (POST)
// ------------------------------------------------------
router.post("/crm/interactions/:id/edit", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { customer, type, assignedTo, status, notes } = req.body;

    await Interaction.findByIdAndUpdate(req.params.id, {
      customer,
      type,
      assignedTo,
      status,
      notes
    });

    res.redirect("/admin/crm");

  } catch (err) {
    console.error("Error updating interaction:", err);
    res.status(500).render("error", { message: "Failed to update interaction" });
  }
});

// ------------------------------------------------------
// CRM — DELETE INTERACTION (GET)
// ------------------------------------------------------
router.get("/crm/interactions/:id/delete", requireAuth, requireAdmin, async (req, res) => {
  try {
    const interaction = await Interaction.findById(req.params.id);

    if (!interaction) {
      return res.status(404).render("error", { message: "Interaction not found" });
    }

    res.render("admin/crm-interaction-delete", {
      title: "Delete Interaction",
      active: "crm",
      user: req.session.user,
      interaction,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading delete page:", err);
    res.status(500).render("error", { message: "Failed to load delete page" });
  }
});

// ------------------------------------------------------
// CRM — DELETE INTERACTION (POST)
// ------------------------------------------------------
router.post("/crm/interactions/:id/delete", requireAuth, requireAdmin, async (req, res) => {
  try {
    await Interaction.findByIdAndDelete(req.params.id);
    res.redirect("/admin/crm");
  } catch (err) {
    console.error("Error deleting interaction:", err);
    res.status(500).render("error", { message: "Failed to delete interaction" });
  }
});

// ------------------------------------------------------
// CRM — CUSTOMER PROFILE BY NAME
// ------------------------------------------------------
router.get("/crm/customers/:name", requireAuth, requireAdmin, async (req, res) => {
  try {
    const customerName = req.params.name;
    const tab = req.query.tab || "all";

    const customerRecord = await Customer.findOne({ name: customerName }).lean();
    if (!customerRecord) {
      return res.status(404).render("error", { message: "Customer not found" });
    }

    const interactions = await Interaction.find({ customer: customerRecord._id })
      .sort({ createdAt: -1 })
      .lean();

    const metrics = {
      total: interactions.length,
      sales: interactions.filter(i => i.type === "sale").length,
      visits: interactions.filter(i => i.type === "visit").length,
      followups: interactions.filter(i => i.type === "followup").length,
      overdue: interactions.filter(i => i.status === "overdue").length
    };

    const users = await User.find().lean();

    res.render("admin/crm-customer-profile", {
      title: "Customer Profile",
      active: "crm",
      user: req.session.user,
      customer: customerName,
      customerRecord,
      interactions,
      metrics,
      tab,
      users,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading customer profile:", err);
    res.status(500).render("error", { message: "Failed to load customer profile" });
  }
});

// ------------------------------------------------------
// CRM — ADD FLAG TO CUSTOMER
// ------------------------------------------------------
router.post("/crm/customers/:name/flags/add", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { label, color } = req.body;

    await Customer.findOneAndUpdate(
      { name: req.params.name },
      { $push: { flags: { label, color } } }
    );

    res.redirect(`/admin/crm/customers/${req.params.name}`);
  } catch (err) {
    console.error("Error adding flag:", err);
    res.status(500).render("error", { message: "Failed to add flag" });
  }
});

// ------------------------------------------------------
// CRM — ADD NOTE TO CUSTOMER
// ------------------------------------------------------
router.post("/crm/customers/:name/notes/add", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { note } = req.body;

    await Customer.findOneAndUpdate(
      { name: req.params.name },
      { $push: { notes: { text: note } } }
    );

    res.redirect(`/admin/crm/customers/${encodeURIComponent(req.params.name)}`);
  } catch (err) {
    console.error("Error adding note:", err);
    res.status(500).render("error", { message: "Failed to add note" });
  }
});

// ------------------------------------------------------
// CRM — EDIT NOTE
// ------------------------------------------------------
router.post("/crm/customers/:name/notes/:noteId/edit", requireAuth, requireAdmin, async (req, res) => {
  try {
    await Customer.updateOne(
      { name: req.params.name, "notes._id": req.params.noteId },
      { $set: { "notes.$.text": req.body.text } }
    );

    res.redirect(`/admin/crm/customers/${encodeURIComponent(req.params.name)}`);
  } catch (err) {
    console.error("Error editing note:", err);
    res.status(500).render("error", { message: "Failed to edit note" });
  }
});

// ------------------------------------------------------
// CRM — DELETE NOTE
// ------------------------------------------------------
router.post("/crm/customers/:name/notes/:noteId/delete", requireAuth, requireAdmin, async (req, res) => {
  try {
    await Customer.findOneAndUpdate(
      { name: req.params.name },
      { $pull: { notes: { _id: req.params.noteId } } }
    );

    res.redirect(`/admin/crm/customers/${encodeURIComponent(req.params.name)}`);
  } catch (err) {
    console.error("Error deleting note:", err);
    res.status(500).render("error", { message: "Failed to delete note" });
  }
});

// ------------------------------------------------------
// CRM — DELETE FLAG
// ------------------------------------------------------
router.post("/crm/customers/:name/flags/:flagId/delete", requireAuth, requireAdmin, async (req, res) => {
  try {
    await Customer.findOneAndUpdate(
      { name: req.params.name },
      { $pull: { flags: { _id: req.params.flagId } } }
    );

    res.redirect(`/admin/crm/customers/${encodeURIComponent(req.params.name)}`);
  } catch (err) {
    console.error("Error deleting flag:", err);
    res.status(500).render("error", { message: "Failed to delete flag" });
  }
});

// ------------------------------------------------------
// EXPORT ROUTER
// ------------------------------------------------------



// ------------------------------------------------------
// CRM — CUSTOMER DASHBOARD BY ID
// ------------------------------------------------------
router.get("/crm/customer/:customerId", requireAuth, requireAdmin, async (req, res) => {
  try {
    const customerId = req.params.customerId;

    const customerRecord = await Customer.findById(customerId);

    if (!customerRecord) {
      return res.status(404).render("error", { message: "Customer not found" });
    }

    const interactions = await Interaction.find({ customer: customerId })
      .sort({ createdAt: -1 });

    const users = await User.find();

    const metrics = {
      total: interactions.length,
      sales: interactions.filter(i => i.type === "sale").length,
      visits: interactions.filter(i => i.type === "visit").length,
      followups: interactions.filter(i => i.type === "followup").length,
      overdue: interactions.filter(i => i.status === "overdue").length
    };

    res.render("admin/crm-customer", {
      title: "Customer CRM",
      active: "crm",
      user: req.session.user,
      customerRecord,
      customer: customerRecord.name,
      interactions,
      metrics,
      users,
      csrfToken: req.csrfToken()
    });

  } catch (err) {
    console.error("Error loading CRM customer page:", err);
    res.status(500).render("error", { message: "Failed to load customer CRM" });
  }
});

// ------------------------------------------------------
// ANALYTICS / CAMPAIGNS / REPORTS / TASKS
// ------------------------------------------------------
router.use("/campaigns", require("./campaign"));
router.use("/reports", require("./reports"));
router.use("/tasks", require("./tasks/taskRoutes"));
// ------------------------------------------------------
// ANALYTICS MODULE
// ------------------------------------------------------
router.use("/analytics", require("./analytics"));


module.exports = router;
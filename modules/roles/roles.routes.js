const express = require("express");
const router = express.Router();
const Role = require("../../models/Role"); // adjust path if needed

router.get("/", async (req, res) => {
  try {
    const roles = await Role.find(); // fetch roles from DB

    res.render("admin/roles", {
      title: "Roles & Permissions",
      active: "roles",
      roles,                     // <-- REQUIRED
      csrfToken: req.csrfToken() // optional but recommended
    });

  } catch (err) {
    console.error("Error loading roles:", err);
    res.status(500).render("error", { message: "Failed to load roles" });
  }
});

module.exports = router;

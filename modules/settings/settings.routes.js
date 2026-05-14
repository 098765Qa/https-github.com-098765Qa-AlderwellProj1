const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.render("admin/settings", {
    title: "Admin Settings",
    active: "settings"
  });
});

module.exports = router;

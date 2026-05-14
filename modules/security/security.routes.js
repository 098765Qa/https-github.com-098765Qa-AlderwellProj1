const express = require("express");
const router = express.Router();

router.get("/password-policy", (req, res) => {
  res.render("admin/password-policy", {
    title: "Password Policy",
    active: "security"
  });
});

module.exports = router;

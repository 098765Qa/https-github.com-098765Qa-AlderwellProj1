const express = require("express");
const router = express.Router();
const { renderAuditPage } = require("../../controllers/admin/audit.controller");

// If you have admin auth middleware, add it here
router.get("/audit", renderAuditPage);

module.exports = router;
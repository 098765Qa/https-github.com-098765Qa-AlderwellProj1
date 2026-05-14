// backend/modules/documents/document.routes.js
const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const Joi = require("joi");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ✅ Correct modular imports
const Document = require("./document.model");
const ComplianceWorkflow = require("../workflows/workflow.model");
const Activity = require("../activity/activity.model");

// -----------------------------
// AUTH + ROLE MIDDLEWARE
// -----------------------------
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

// -----------------------------
// RATE LIMIT + SLOWDOWN
// -----------------------------
const docLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many document requests"
});

const docSlowdown = slowDown({
  windowMs: 60 * 1000,
  delayAfter: 15,
  delayMs: 300
});

// -----------------------------
// SANITIZATION + NO-CACHE
// -----------------------------
router.use(mongoSanitize());
router.use(xss());
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// -----------------------------
// FILE UPLOAD SECURITY
// -----------------------------
const allowedExtensions = [".pdf", ".docx", ".xlsx", ".png", ".jpg"];

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    const safeName =
      Date.now() +
      "-" +
      file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return cb(new Error("Invalid file type"));
    }
    cb(null, true);
  }
});

// -----------------------------
// VALIDATION SCHEMAS
// -----------------------------
const linkWorkflowSchema = Joi.object({
  workflowId: Joi.string().required()
});

// -----------------------------
// GET ALL DOCUMENTS (ADMIN ONLY)
// -----------------------------
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  docLimiter,
  docSlowdown,
  async (req, res) => {
    try {
      const docs = await Document.find().lean();
      res.json({ success: true, documents: docs });
    } catch (err) {
      res.status(500).json({ error: "Failed to load documents" });
    }
  }
);

// -----------------------------
// UPLOAD DOCUMENT (ADMIN + STAFF)
// -----------------------------
router.post(
  "/upload",
  requireAuth,
  requireRole("admin", "staff"),
  docLimiter,
  docSlowdown,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const doc = await Document.create({
        name: req.file.originalname,
        filePath: req.file.path.replace(/\\/g, "/"),
        fileType: path.extname(req.file.originalname),
        uploadedBy: req.user._id
      });

      await Activity.create({
        message: "Document uploaded",
        type: "document-upload",
        meta: { user: req.user._id, documentId: doc._id }
      });

      res.json({ success: true, document: doc });
    } catch (err) {
      res.status(500).json({ error: "Upload failed" });
    }
  }
);

// -----------------------------
// DOWNLOAD DOCUMENT (ADMIN + STAFF)
// -----------------------------
router.get(
  "/download/:id",
  requireAuth,
  requireRole("admin", "staff"),
  docLimiter,
  docSlowdown,
  async (req, res) => {
    try {
      const doc = await Document.findById(req.params.id);

      if (!doc) return res.status(404).json({ error: "Document not found" });

      const filePath = path.join(process.cwd(), doc.filePath);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: "File missing on server" });
      }

      res.download(filePath, doc.name);
    } catch (err) {
      res.status(500).json({ error: "Failed to download file" });
    }
  }
);

// -----------------------------
// DELETE DOCUMENT (ADMIN ONLY)
// -----------------------------
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  docLimiter,
  docSlowdown,
  async (req, res) => {
    try {
      const doc = await Document.findByIdAndDelete(req.params.id);

      if (!doc) return res.status(404).json({ error: "Document not found" });

      await Activity.create({
        message: "Document deleted",
        type: "document-delete",
        meta: { user: req.user._id, documentId: req.params.id }
      });

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete document" });
    }
  }
);

// -----------------------------
// LINK DOCUMENT TO WORKFLOW (ADMIN ONLY)
// -----------------------------
router.post(
  "/:id/link-workflow",
  requireAuth,
  requireRole("admin"),
  docLimiter,
  docSlowdown,
  async (req, res) => {
    try {
      const { error, value } = linkWorkflowSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: "Invalid workflow ID" });
      }

      const workflow = await ComplianceWorkflow.findById(value.workflowId);
      if (!workflow)
        return res.status(404).json({ error: "Workflow not found" });

      const doc = await Document.findByIdAndUpdate(
        req.params.id,
        { workflowId: value.workflowId },
        { new: true }
      );

      await Activity.create({
        message: "Document linked to workflow",
        type: "document-workflow-link",
        meta: { user: req.user._id, documentId: req.params.id }
      });

      res.json({ success: true, document: doc });
    } catch (err) {
      res.status(500).json({ error: "Failed to link workflow" });
    }
  }
);

module.exports = router;
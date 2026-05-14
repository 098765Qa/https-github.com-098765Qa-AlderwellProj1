// ---------------------------------------------
// Alderwell Unified Server (CLEAN + STABLE)
// ---------------------------------------------
require("dotenv").config();

// ---------------------------------------------
// CORE IMPORTS
// ---------------------------------------------
const express = require("express");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const expressLayouts = require("express-ejs-layouts");
const flash = require("connect-flash");

const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const slowDown = require("express-slow-down");

const csrf = require("csurf");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const methodOverride = require("method-override");

// ---------------------------------------------
// APP INIT
// ---------------------------------------------
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

// ---------------------------------------------
// DB
// ---------------------------------------------
const connectDB = require("./utils/db");
connectDB();

// ---------------------------------------------
// HTTPS CERTS
// ---------------------------------------------
const certsDir = path.join(__dirname, "certs");
const credentials = {
  key: fs.readFileSync(path.join(certsDir, "localhost+2-key.pem")),
  cert: fs.readFileSync(path.join(certsDir, "localhost+2.pem")),
};

// ---------------------------------------------
// NONCE (CSP)
// ---------------------------------------------
app.use((req, res, next) => {
  res.locals.scriptNonce = crypto.randomBytes(16).toString("base64");
  next();
});

// ---------------------------------------------
// SECURITY HEADERS
// ---------------------------------------------
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "https://cdn.jsdelivr.net",
          (req, res) => `'nonce-${res.locals.scriptNonce}'`
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:"],
        objectSrc: ["'none'"]
      }
    }
  })
);

// ---------------------------------------------
// BASIC SECURITY
// ---------------------------------------------
app.use(cors({ origin: true, credentials: true }));
app.use(mongoSanitize());
app.use(xss());

app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));
app.use(slowDown({ windowMs: 15 * 60 * 1000, delayAfter: 100, delayMs: 200 }));

// ---------------------------------------------
// BODY PARSER (20MB FOR PDF CHARTS)
// ---------------------------------------------
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));
app.use(methodOverride("_method"));

// ---------------------------------------------
// SESSION
// ---------------------------------------------
app.use(
  session({
    name: "alderwell.sid",
    secret: process.env.SESSION_SECRET || "dev-secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI
    }),
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax"
    }
  })
);

// ---------------------------------------------
// FLASH + PASSPORT
// ---------------------------------------------
app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

// ---------------------------------------------
// CSRF
// ---------------------------------------------
app.use(csrf());
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
});

// ---------------------------------------------
// VIEW ENGINE + LAYOUT
// ---------------------------------------------
app.use(expressLayouts);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.set("layout", "layouts/main");

// ---------------------------------------------
// STATIC
// ---------------------------------------------
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------------------------------------------
// GLOBAL LOCALS
// ---------------------------------------------
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.flash = req.flash();
  res.locals.notifications = [];
  res.locals.q = "";
  next();
});

// ---------------------------------------------
// ROUTES
// ---------------------------------------------
const adminRoutes = require("./modules/admin/admin.routes");
const userRoutes = require("./modules/admin/users/users.routes");


// MAIN ADMIN ROUTES
app.use("/admin", adminRoutes);

// USERS MODULE ROUTES (THIS WAS MISSING)
app.use("/admin", userRoutes);

// ---------------------------------------------
// ROOT
// ---------------------------------------------
app.get("/", (req, res) => {
  res.redirect("/admin/login");
});

// ---------------------------------------------
// ERROR HANDLER
// ---------------------------------------------
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  if (err.code === "EBADCSRFTOKEN") {
    return res.status(403).send("Invalid CSRF token");
  }

  res.status(500).render("error", {
    layout: "layouts/auth",
    message: "Something went wrong"
  });
});

// ---------------------------------------------
// START SERVER
// ---------------------------------------------
const PORT = process.env.WEB_PORT || 4000;

https.createServer(credentials, app).listen(PORT, () => {
  console.log(`🔐 Server running https://localhost:${PORT}`);
  console.log("✅ MongoDB connected");
});

// middleware/auth.js

/**
 * Middleware to require login for protected routes.
 * Redirects to /admin/login if user is not logged in.
 */
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/admin/login");
  }

  // Attach user to request for convenience
  req.user = req.session.user;
  next();
}

/**
 * Middleware to require admin role for certain routes.
 * Sends 403 Forbidden if user is not admin.
 */
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.status(403).send("Forbidden");
  }

  // Attach user to request for convenience
  req.user = req.session.user;
  next();
}

module.exports = {
  requireLogin,
  requireAdmin
};

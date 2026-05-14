module.exports = function adminOnly(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin") {
    return res.redirect("/admin/login");
  }

  req.user = req.session.user; // optional consistency
  next();
};
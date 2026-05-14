const AuditLog = require("../../modules/audit/audit.model");

exports.renderAuditPage = async (req, res) => {
  try {
    const filters = {
      user: req.query.user || "",
      action: req.query.action || "all",
      from: req.query.from || "",
      to: req.query.to || ""
    };

    const query = {};

    // USER FILTER (email or ObjectId)
    if (filters.user) {
      if (/^[0-9a-fA-F]{24}$/.test(filters.user)) {
        query["actor.id"] = filters.user;
      } else {
        query["actor.email"] = filters.user;
      }
    }

    // ACTION FILTER
    if (filters.action && filters.action !== "all") {
      query.action = filters.action;
    }

    // DATE FILTER
    if (filters.from || filters.to) {
      query.timestamp = {};
      if (filters.from) query.timestamp.$gte = new Date(filters.from);
      if (filters.to) query.timestamp.$lte = new Date(filters.to + "T23:59:59");
    }

    const logs = await AuditLog.find(query)
      .sort({ timestamp: -1 })
      .limit(200)
      .lean();

    res.render("admin/audit", { logs, filters });

  } catch (err) {
    console.error("Audit page error:", err);
    res.render("admin/audit", { logs: [], filters: {} });
  }
};
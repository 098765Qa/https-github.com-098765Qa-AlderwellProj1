const Audit = require("./audit.model");

async function logAudit(actor, action, meta = {}, category = "system") {
  try {
    await Audit.create({
      actor: {
        id: actor.id,
        email: actor.email,
        role: actor.role,
        ip: actor.ip,
        userAgent: actor.userAgent
      },
      action,
      meta,
      category,
      timestamp: new Date()
    });
  } catch (err) {
    console.error("Audit log error:", err.message);
  }
}

module.exports = { logAudit };
const Visit = require("./visit.model");
const Activity = require("../activity/activity.model");

// Create visit
exports.createVisit = async ({ user, data }) => {
  const visit = await Visit.create({
    repId: user._id,                // ✔ matches your schema
    clientName: data.clientName,    // ✔ required field
    campaignId: data.campaignId || null,
    notes: data.notes || "",
  });

  await Activity.create({
    message: "Visit logged",
    type: "visit-create",
    meta: { visitId: visit._id, rep: user._id },
  });

  return visit;
};

// Add follow-up
exports.addFollowUp = async ({ user, visitId, note }) => {
  const visit = await Visit.findById(visitId);

  if (!visit) throw new Error("Visit not found");
  if (String(visit.repId) !== String(user._id)) throw new Error("Forbidden");

  visit.followUps.push({ note });   // ✔ matches FollowUpSchema
  visit.status = "Follow-Up Required";

  await visit.save();

  await Activity.create({
    message: "Follow-up added",
    type: "followup-create",
    meta: { visitId: visit._id, rep: user._id },
  });

  return visit;
};

// Update status
exports.updateStatus = async ({ user, visitId, status }) => {
  const visit = await Visit.findById(visitId);

  if (!visit) throw new Error("Visit not found");
  if (String(visit.repId) !== String(user._id)) throw new Error("Forbidden");

  visit.status = status;            // ✔ matches enum in schema
  await visit.save();

  await Activity.create({
    message: "Visit status updated",
    type: "visit-status",
    meta: { visitId: visit._id, rep: user._id, status },
  });

  return visit;
};
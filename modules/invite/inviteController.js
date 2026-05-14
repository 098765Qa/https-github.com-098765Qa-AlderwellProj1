const Invite = require("./invite.model");
const { generateInviteCode } = require("./inviteUtils");
const transporter = require("../../config/mail"); // secure transporter

// CREATE invite
exports.createInvite = async (req, res) => {
  try {
    const { role, email } = req.body;

    const invite = await Invite.create({
      code: generateInviteCode(),
      role: role || "staff",
      email: email || null,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 1 week
    });

    res.json({ success: true, invite });
  } catch (err) {
    console.error("Create invite error:", err);
    res.status(500).json({ success: false });
  }
};

// LIST invites
exports.listInvites = async (req, res) => {
  try {
    const invites = await Invite.find().sort({ createdAt: -1 });
    res.json(invites);
  } catch (err) {
    res.status(500).json([]);
  }
};

// DELETE invite
exports.deleteInvite = async (req, res) => {
  try {
    await Invite.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};

// SEND invite email
exports.sendInviteEmail = async (req, res) => {
  try {
    const { email } = req.body;
    const invite = await Invite.findById(req.params.id);

    if (!invite) return res.status(404).json({ success: false });

    const link = `https://localhost:4000/register?invite=${invite.code}`;

    await transporter.sendMail({
      to: email,
      subject: "Your Alderwell Staff Invite",
      html: `
        <p>You have been invited to join Alderwell.</p>
        <p><strong>Invite Code:</strong> ${invite.code}</p>
        <p>Click here to register:</p>
        <a href="${link}">${link}</a>
      `
    });

    res.json({ success: true });
  } catch (err) {
    console.error("Email error:", err);
    res.status(500).json({ success: false });
  }
};
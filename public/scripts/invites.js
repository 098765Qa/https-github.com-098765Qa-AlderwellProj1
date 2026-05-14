// Secure external script, CSP-compliant
console.log("Invite script loaded");

// DOM Elements
const inviteListEl = document.getElementById("inviteList");
const inviteMessageEl = document.getElementById("inviteMessage");
const createBtn = document.getElementById("createInvite");
const roleSelect = document.getElementById("inviteRole");
const emailInput = document.getElementById("inviteEmail");

const qrModal = document.getElementById("qrModal");
const qrCanvas = document.getElementById("qrCanvas");
const qrLabel = document.getElementById("qrCodeLabel");
const closeQrBtn = document.getElementById("closeQr");

// CSRF token from meta
const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");

// --- QR Placeholder ---
function drawQrPlaceholder(code) {
  const ctx = qrCanvas.getContext("2d");
  qrCanvas.width = 200;
  qrCanvas.height = 200;

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 200, 200);

  ctx.fillStyle = "#000";
  ctx.font = "14px monospace";
  ctx.textAlign = "center";

  ctx.fillText("QR for:", 100, 90);
  ctx.fillText(code, 100, 110);
}

function openQrModal(code) {
  qrLabel.textContent = `Invite code: ${code}`;
  drawQrPlaceholder(code);
  qrModal.classList.remove("hidden");
}

closeQrBtn.addEventListener("click", () => {
  qrModal.classList.add("hidden");
});

// --- Fetch Invites ---
async function loadInvites() {
  try {
    const res = await fetch("/admin/invites/list", { headers: { "Accept": "application/json" } });
    if (!res.ok) throw new Error("Failed to load invites");
    const invites = await res.json();

    inviteListEl.innerHTML = invites.length
      ? invites.map(inviteCardHtml).join("")
      : "<p>No invites yet.</p>";

    attachInviteActions();
  } catch (err) {
    console.error("Load invites error:", err);
    inviteListEl.innerHTML = "<p>Error loading invites.</p>";
  }
}

function inviteCardHtml(i) {
  return `
    <div class="invite-card" data-id="${i._id}" data-code="${i.code}">
      <p><strong>Code:</strong> ${i.code}</p>
      <p><strong>Role:</strong> ${i.role}</p>
      <p><strong>Used:</strong> ${i.used ? "Yes" : "No"}</p>
      <p><strong>Expires:</strong> ${new Date(i.expiresAt).toLocaleString()}</p>
      ${i.email ? `<p><strong>Email:</strong> ${i.email}</p>` : ""}
      <div class="invite-actions">
        <button class="btn btn-small btn-outline copy-btn">Copy</button>
        <button class="btn btn-small btn-outline qr-btn">QR</button>
        <button class="btn btn-small btn-outline email-btn">Send Email</button>
        <button class="btn btn-small btn-danger delete-btn">Delete</button>
      </div>
    </div>`;
}

// --- Actions ---
function attachInviteActions() {
  const cards = inviteListEl.querySelectorAll(".invite-card");

  cards.forEach(card => {
    const id = card.dataset.id;
    const code = card.dataset.code;

    card.querySelector(".copy-btn")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(code); inviteMessageEl.textContent = `Copied invite code: ${code}`; }
      catch { inviteMessageEl.textContent = "Failed to copy code."; }
    });

    card.querySelector(".delete-btn")?.addEventListener("click", async () => {
      if (!confirm("Delete this invite?")) return;
      try {
        const res = await fetch(`/admin/invites/${id}`, {
          method: "DELETE",
          headers: { "CSRF-Token": csrfToken }
        });
        const data = await res.json();
        inviteMessageEl.textContent = data.success ? "Invite deleted." : "Error deleting invite.";
        if (data.success) loadInvites();
      } catch (err) { console.error(err); }
    });

    card.querySelector(".email-btn")?.addEventListener("click", async () => {
      const email = prompt("Enter email to send this invite to:");
      if (!email) return;
      try {
        const res = await fetch(`/admin/invites/${id}/send-email`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "CSRF-Token": csrfToken },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        inviteMessageEl.textContent = data.success ? `Invite email sent to ${email}` : "Error sending invite email.";
      } catch (err) { console.error(err); }
    });

    card.querySelector(".qr-btn")?.addEventListener("click", () => openQrModal(code));
  });
}

// --- Create Invite ---
createBtn?.addEventListener("click", async () => {
  const role = roleSelect.value || "staff";
  const email = emailInput.value.trim() || null;

  try {
    const res = await fetch("/admin/invites/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CSRF-Token": csrfToken },
      body: JSON.stringify({ role, email })
    });
    const data = await res.json();
    inviteMessageEl.textContent = data.success && data.invite
      ? `Invite created: ${data.invite.code}`
      : "Error creating invite.";

    if (data.success) { emailInput.value = ""; loadInvites(); }
  } catch (err) {
    console.error(err);
    inviteMessageEl.textContent = "Network error creating invite.";
  }
});

// --- Initial Load + Auto-refresh ---
loadInvites();
setInterval(loadInvites, 15000);
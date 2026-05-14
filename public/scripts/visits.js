document.addEventListener("DOMContentLoaded", () => {
  const staffId = window.STAFF_ID;

  const visitList = document.getElementById("visitList");
  const campaignSelect = document.getElementById("campaignId");

  async function safeJson(res) {
    try { return await res.json(); }
    catch { return null; }
  }

  // -----------------------------
  // LOAD ACTIVE CAMPAIGNS
  // -----------------------------
  async function loadCampaigns() {
    const res = await fetch("http://localhost:4500/api/campaigns?activeOnly=true");
    const payload = await safeJson(res);

    if (!payload?.success) return;

    const campaigns = payload.campaigns || [];

    campaignSelect.innerHTML = `
      <option value="">No Campaign</option>
      ${campaigns.map(c => `
        <option value="${c._id}">${c.name}</option>
      `).join("")}
    `;
  }

  // -----------------------------
  // LOAD VISITS
  // -----------------------------
  async function loadVisits() {
    const res = await fetch("http://localhost:4500/api/visits");
    const payload = await safeJson(res);

    if (!payload?.success) {
      visitList.innerHTML = "<p>Failed to load visits.</p>";
      return;
    }

    const visits = payload.visits;

    if (!visits || visits.length === 0) {
      visitList.innerHTML = "<p>No visits logged yet.</p>";
      return;
    }

    visitList.innerHTML = visits.map(v => `
      <div class="visit-item">
        <h3>${v.clientName} <span class="tag">${v.visitType}</span></h3>
        <p>${v.notes}</p>
        <small>${new Date(v.createdAt).toLocaleString()}</small>
      </div>
    `).join("");
  }

  // -----------------------------
  // SUBMIT VISIT
  // -----------------------------
  document.getElementById("visitForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const clientName = document.getElementById("clientName").value;
    const visitType = document.getElementById("visitType").value;
    const notes = document.getElementById("notes").value;
    const campaignId = campaignSelect.value || null;

    await fetch("http://localhost:4500/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientName, visitType, notes, campaignId })
    });

    document.getElementById("visitForm").reset();
    loadVisits();
  });

  // Initial load
  loadCampaigns();
  loadVisits();
});
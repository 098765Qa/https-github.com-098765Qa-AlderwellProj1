document.addEventListener("DOMContentLoaded", async () => {
  const salesPreviewBody = document.getElementById("sales-preview");
  const campaignsPreviewBody = document.getElementById("campaigns-preview");

  async function safeJson(res) {
    try { return await res.json(); }
    catch { return null; }
  }

  // Load sales preview
  async function loadSalesPreview() {
    const res = await fetch("/api/reports/sales/data");
    const payload = await safeJson(res);

    if (!payload?.success) {
      salesPreviewBody.innerHTML = `<tr><td colspan="5">Failed to load sales data</td></tr>`;
      return;
    }

    const rows = payload.rows.slice(0, 10);

    if (rows.length === 0) {
      salesPreviewBody.innerHTML = `<tr><td colspan="5">No sales activity found</td></tr>`;
      return;
    }

    salesPreviewBody.innerHTML = rows.map(r => `
      <tr>
        <td>${new Date(r.date).toLocaleString()}</td>
        <td>${r.staff}</td>
        <td>${r.clientName}</td>
        <td>${r.visitType}</td>
        <td>${r.outcome}</td>
      </tr>
    `).join("");
  }

  // Load campaign preview
  async function loadCampaignsPreview() {
    const res = await fetch("/api/reports/campaigns/data");
    const payload = await safeJson(res);

    if (!payload?.success) {
      campaignsPreviewBody.innerHTML = `<tr><td colspan="5">Failed to load campaign data</td></tr>`;
      return;
    }

    const rows = payload.rows.slice(0, 10);

    if (rows.length === 0) {
      campaignsPreviewBody.innerHTML = `<tr><td colspan="5">No campaigns found</td></tr>`;
      return;
    }

    campaignsPreviewBody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.name}</td>
        <td>${r.product}</td>
        <td>${r.startDate ? new Date(r.startDate).toLocaleDateString() : ""}</td>
        <td>${r.endDate ? new Date(r.endDate).toLocaleDateString() : ""}</td>
        <td>${r.status}</td>
      </tr>
    `).join("");
  }

  // Download helpers
  function download(url) {
    window.location.href = url;
  }

  document.getElementById("sales-csv").addEventListener("click", () => {
    download("/api/reports/sales/csv");
  });

  document.getElementById("sales-pdf").addEventListener("click", () => {
    download("/api/reports/sales/pdf");
  });

  document.getElementById("campaigns-csv").addEventListener("click", () => {
    download("/api/reports/campaigns/csv");
  });

  document.getElementById("campaigns-pdf").addEventListener("click", () => {
    download("/api/reports/campaigns/pdf");
  });

  // Initial load
  loadSalesPreview();
  loadCampaignsPreview();
});
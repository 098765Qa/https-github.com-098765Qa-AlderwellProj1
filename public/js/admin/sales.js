console.log("SALES.JS LOADED");

// -------------------------------
// CONFIG
// -------------------------------
const API_BASE = "https://localhost:4500/api/sales";

// DOM elements
const tableBody = document.getElementById("sales-table");
const filterForm = document.getElementById("sales-filter-form");

// Totals elements
const totalAmountEl = document.getElementById("sales-total-amount");
const totalCountEl = document.getElementById("sales-total-count");

// Filters
const fRep = document.getElementById("filter-rep");
const fCampaign = document.getElementById("filter-campaign");
const fFrom = document.getElementById("filter-from");
const fTo = document.getElementById("filter-to");
const fType = document.getElementById("filter-type");
const fStatus = document.getElementById("filter-status");

// -------------------------------
// CSRF TOKEN
// -------------------------------
async function getCsrfToken() {
  const res = await fetch("https://localhost:4500/api/csrf-token", {
    credentials: "include",
  });
  const json = await res.json();
  return json.csrfToken;
}

// -------------------------------
// FETCH SALES
// -------------------------------
async function fetchSales() {
  const csrfToken = await getCsrfToken();

  const params = new URLSearchParams();

  if (fRep.value) params.append("repId", fRep.value);
  if (fCampaign.value) params.append("campaignId", fCampaign.value);
  if (fFrom.value) params.append("dateFrom", fFrom.value);
  if (fTo.value) params.append("dateTo", fTo.value);
  if (fType.value) params.append("type", fType.value);
  if (fStatus.value) params.append("status", fStatus.value);

  const res = await fetch(`${API_BASE}?${params}`, {
    method: "GET",
    credentials: "include",
    headers: {
      "x-csrf-token": csrfToken,
    },
  });

  const json = await res.json();
  return json.data || [];
}

// -------------------------------
// RENDER TABLE
// -------------------------------
function renderTable(data) {
  if (!data.length) {
    tableBody.innerHTML =
      `<tr><td colspan="10" class="empty-state">No results found</td></tr>`;
    return;
  }

  tableBody.innerHTML = data
    .map(
      (s) => `
      <tr>
        <td>${s.repId?.name || "-"}</td>
        <td>${s.campaignId?.name || "-"}</td>
        <td>${s.clientName}</td>
        <td>${s.type}</td>
        <td>${s.status}</td>
        <td>£${s.amount || 0}</td>
        <td>${new Date(s.date).toLocaleDateString()}</td>
        <td>${
          s.followUpDate
            ? new Date(s.followUpDate).toLocaleDateString()
            : "-"
        }</td>
        <td>${s.notes || "-"}</td>
        <td>
          <select data-id="${s._id}" class="status-update">
            <option value="planned" ${
              s.status === "planned" ? "selected" : ""
            }>Planned</option>
            <option value="completed" ${
              s.status === "completed" ? "selected" : ""
            }>Completed</option>
            <option value="cancelled" ${
              s.status === "cancelled" ? "selected" : ""
            }>Cancelled</option>
          </select>
        </td>
      </tr>
    `
    )
    .join("");
}

// -------------------------------
// UPDATE TOTALS
// -------------------------------
function renderTotals(data) {
  const totalAmount = data.reduce((sum, s) => sum + (s.amount || 0), 0);

  if (totalAmountEl) {
    totalAmountEl.textContent = `£${totalAmount.toFixed(2)}`;
  }
  if (totalCountEl) {
    totalCountEl.textContent = data.length.toString();
  }
}

// -------------------------------
// UPDATE STATUS
// -------------------------------
async function updateStatus(id, status) {
  const csrfToken = await getCsrfToken();

  await fetch(`${API_BASE}/${id}/status`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "x-csrf-token": csrfToken,
    },
    body: JSON.stringify({ status }),
  });
}

// -------------------------------
// CHARTS
// -------------------------------
function buildCharts(data) {
  // Sales Over Time
  const chart1 = echarts.init(
    document.getElementById("chart-sales-over-time")
  );
  const groupedByDate = {};

  data.forEach((s) => {
    const d = new Date(s.date).toLocaleDateString();
    groupedByDate[d] = (groupedByDate[d] || 0) + (s.amount || 0);
  });

  chart1.setOption({
    xAxis: { type: "category", data: Object.keys(groupedByDate) },
    yAxis: { type: "value" },
    series: [{ data: Object.values(groupedByDate), type: "line", smooth: true }],
  });

  // Sales by Rep
  const chart2 = echarts.init(document.getElementById("chart-sales-by-rep"));
  const byRep = {};

  data.forEach((s) => {
    const rep = s.repId?.name || "Unknown";
    byRep[rep] = (byRep[rep] || 0) + (s.amount || 0);
  });

  chart2.setOption({
    xAxis: { type: "category", data: Object.keys(byRep) },
    yAxis: { type: "value" },
    series: [{ data: Object.values(byRep), type: "bar" }],
  });

  // Sales by Campaign
  const chart3 = echarts.init(
    document.getElementById("chart-sales-by-campaign")
  );
  const byCampaign = {};

  data.forEach((s) => {
    const camp = s.campaignId?.name || "None";
    byCampaign[camp] = (byCampaign[camp] || 0) + (s.amount || 0);
  });

  chart3.setOption({
    xAxis: { type: "category", data: Object.keys(byCampaign) },
    yAxis: { type: "value" },
    series: [{ data: Object.values(byCampaign), type: "bar" }],
  });
}

// -------------------------------
// LOAD + RENDER EVERYTHING
// -------------------------------
async function loadSales() {
  const data = await fetchSales();
  renderTable(data);
  renderTotals(data);
  buildCharts(data);
}

// -------------------------------
// EVENT LISTENERS
// -------------------------------
if (filterForm) {
  filterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    loadSales();
  });
}

document.addEventListener("change", (e) => {
  if (e.target.classList.contains("status-update")) {
    updateStatus(e.target.dataset.id, e.target.value);
  }
});

// -------------------------------
// INIT
// -------------------------------
loadSales();
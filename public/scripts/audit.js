document.addEventListener("DOMContentLoaded", () => {
  const table = document.getElementById("audit-table");
  const summary = document.getElementById("audit-summary");
  const form = document.getElementById("audit-filters");

  let logs = []; // Will hold fetched or demo logs

  // ----- Sample demo data (replace with API fetch) -----
  logs = [
    { time: "2026-03-18T09:15:00Z", user: "admin@alderwell.com", action: "login", details: "Admin login successful" },
    { time: "2026-03-18T10:00:00Z", user: "staff1@alderwell.com", action: "document-upload", details: "Uploaded prescription protocol.pdf" },
    { time: "2026-03-18T10:30:00Z", user: "staff2@alderwell.com", action: "workflow-change", details: "Updated approval step for Document ID 42" },
    { time: "2026-03-18T11:00:00Z", user: "admin@alderwell.com", action: "campaign-update", details: "Archived Campaign ID 5" },
    { time: "2026-03-18T11:15:00Z", user: "staff1@alderwell.com", action: "login", details: "Staff login successful" },
    { time: "2026-03-18T12:00:00Z", user: "admin@alderwell.com", action: "admin-action", details: "Changed user role for staff2" },
  ];

  function renderLogs(logsToRender) {
    if (!logsToRender.length) {
      table.innerHTML = `<tr><td colspan="4">No activity found.</td></tr>`;
      return;
    }

    table.innerHTML = logsToRender
      .map(log => `
        <tr>
          <td>${new Date(log.time).toLocaleString()}</td>
          <td>${log.user}</td>
          <td>${log.action.replace(/-/g," ")}</td>
          <td>${log.details}</td>
        </tr>
      `)
      .join("");

    // Update summary
    const counts = { "document-upload":0, "workflow-change":0, "campaign-update":0, "login":0, "admin-action":0 };
    logsToRender.forEach(l => counts[l.action] = (counts[l.action]||0)+1);

    summary.innerHTML = `
      <li>Document uploads: ${counts["document-upload"]}</li>
      <li>Workflow changes: ${counts["workflow-change"]}</li>
      <li>Campaign updates: ${counts["campaign-update"]}</li>
      <li>User logins: ${counts["login"]}</li>
      <li>Admin actions: ${counts["admin-action"]}</li>
    `;
  }

  // Initial render
  renderLogs(logs);

  // Filter handler
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const userFilter = document.getElementById("filter-user").value.toLowerCase();
    const actionFilter = document.getElementById("filter-action").value;
    const fromDate = document.getElementById("filter-from").value;
    const toDate = document.getElementById("filter-to").value;

    const filtered = logs.filter(log => {
      let pass = true;
      if (userFilter && !log.user.toLowerCase().includes(userFilter)) pass = false;
      if (actionFilter !== "All" && log.action !== actionFilter) pass = false;
      if (fromDate && new Date(log.time) < new Date(fromDate)) pass = false;
      if (toDate && new Date(log.time) > new Date(toDate)) pass = false;
      return pass;
    });

    renderLogs(filtered);
  });

  // Clear filters
  document.getElementById("btn-clear-filters").addEventListener("click", () => {
    form.reset();
    renderLogs(logs);
  });
});
// /public/scripts/staff-dashboard.js
document.addEventListener("DOMContentLoaded", () => {
  // -----------------------------------------------------
  // SECURE FETCH WRAPPER
  // -----------------------------------------------------
  async function apiGet(url) {
    try {
      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          "Content-Type": "application/json"
        }
      });

      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.error("API error:", err);
      return null;
    }
  }

  // -----------------------------------------------------
  // SAFE DOM ELEMENT CREATOR
  // -----------------------------------------------------
  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  }

  // -----------------------------------------------------
  // RENDER LIST ITEMS SAFELY
  // -----------------------------------------------------
  function renderList(container, items, formatter) {
    container.innerHTML = ""; // safe clear

    if (!items || items.length === 0) {
      container.appendChild(el("p", "muted", "No items found."));
      return;
    }

    items.forEach(item => {
      const wrapper = el("div", "list-item");
      formatter(wrapper, item);
      container.appendChild(wrapper);
    });
  }

  // -----------------------------------------------------
  // LOAD DOCUMENTS
  // -----------------------------------------------------
  async function loadDocuments() {
    const payload = await apiGet("/api/documents");
    const docs = payload?.documents || [];

    const stat = document.getElementById("stat-documents");
    const list = document.getElementById("dash-documents");

    if (stat) stat.textContent = docs.length;
    if (!list) return;

    renderList(list, docs.slice(0, 5), (wrapper, d) => {
      const left = el("div");
      left.appendChild(el("div", "list-title", d.name));
      left.appendChild(
        el("div", "list-meta", new Date(d.createdAt).toLocaleString())
      );

      const actions = el("div", "list-actions");
      const viewBtn = el("a", "list-btn list-btn-view", "View");
      viewBtn.href = d.filePath;
      viewBtn.target = "_blank";

      const downloadBtn = el("a", "list-btn list-btn-download", "Download");
      downloadBtn.href = `/api/documents/download/${d._id}`;

      actions.appendChild(viewBtn);
      actions.appendChild(downloadBtn);

      wrapper.appendChild(left);
      wrapper.appendChild(actions);
    });
  }

  // -----------------------------------------------------
  // LOAD WORKFLOWS
  // -----------------------------------------------------
  async function loadWorkflows() {
    const payload = await apiGet("/api/workflows");
    const workflows = payload?.workflows || [];

    const stat = document.getElementById("stat-workflows");
    const list = document.getElementById("dash-workflows");

    if (stat) stat.textContent = workflows.length;
    if (!list) return;

    renderList(list, workflows.slice(0, 5), (wrapper, w) => {
      const left = el("div");
      left.appendChild(el("div", "list-title", w.name));
      left.appendChild(
        el(
          "div",
          "list-meta",
          `Status: ${w.status} • Updated: ${new Date(
            w.updatedAt || w.createdAt
          ).toLocaleString()}`
        )
      );
      wrapper.appendChild(left);
    });
  }

  // -----------------------------------------------------
  // LOAD TASKS
  // -----------------------------------------------------
  async function loadTasks() {
    const summary = await apiGet("/api/tasks/summary/staff");
    const stat = document.getElementById("stat-tasks");
    if (stat) stat.textContent = summary?.pending || 0;

    const payload = await apiGet("/api/tasks");
    const tasks = payload?.tasks || [];

    const list = document.getElementById("dash-tasks");
    if (!list) return;

    renderList(list, tasks.slice(0, 5), (wrapper, t) => {
      const left = el("div");
      left.appendChild(el("div", "list-title", t.title));
      left.appendChild(
        el(
          "div",
          "list-meta",
          `Due: ${
            t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "N/A"
          }`
        )
      );
      wrapper.appendChild(left);
    });
  }

  // -----------------------------------------------------
  // LOAD NOTIFICATIONS
  // -----------------------------------------------------
  async function loadNotifications() {
    const payload = await apiGet("/api/notifications");
    const notifications = payload?.notifications || [];

    const stat = document.getElementById("stat-alerts");
    const list = document.getElementById("dash-notifications");

    if (stat) stat.textContent = notifications.length;
    if (!list) return;

    renderList(list, notifications.slice(0, 5), (wrapper, n) => {
      const left = el("div");
      left.appendChild(el("div", "list-title", n.title));
      left.appendChild(
        el("div", "list-meta", new Date(n.createdAt).toLocaleString())
      );
      wrapper.appendChild(left);
    });
  }

  // -----------------------------------------------------
  // LOAD RECENT ACTIVITY (COMBINED)
  // -----------------------------------------------------
  async function loadActivity() {
    const docs = (await apiGet("/api/documents"))?.documents || [];
    const workflows = (await apiGet("/api/workflows"))?.workflows || [];
    const notifications = (await apiGet("/api/notifications"))?.notifications || [];

    const combined = [
      ...docs.slice(0, 2).map(d => ({
        type: "Document",
        label: d.name,
        date: d.createdAt
      })),
      ...workflows.slice(0, 2).map(w => ({
        type: "Workflow",
        label: w.name,
        date: w.updatedAt || w.createdAt
      })),
      ...notifications.slice(0, 2).map(n => ({
        type: "Notification",
        label: n.title,
        date: n.createdAt
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    const list = document.getElementById("dash-activity");
    if (!list) return;

    renderList(list, combined.slice(0, 6), (wrapper, a) => {
      const left = el("div");
      left.appendChild(el("div", "list-title", `${a.type}: ${a.label}`));
      left.appendChild(
        el("div", "list-meta", new Date(a.date).toLocaleString())
      );
      wrapper.appendChild(left);
    });
  }

  // -----------------------------------------------------
  // INIT
  // -----------------------------------------------------
  loadDocuments();
  loadWorkflows();
  loadTasks();
  loadNotifications();
  loadActivity();
});
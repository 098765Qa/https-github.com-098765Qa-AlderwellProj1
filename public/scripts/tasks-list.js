console.log("Tasks script loaded");

let currentTaskId = null;

async function loadTasks() {
  try {
    const res = await fetch("https://localhost:4500/api/tasks", {
      method: "GET",
      credentials: "include",
      headers: { "CSRF-Token": window.csrfToken }
    });

    if (!res.ok) {
      console.error("Failed to load tasks:", res.status);
      document.getElementById("taskList").innerHTML =
        "<p>Failed to load tasks.</p>";
      return;
    }

    const data = await res.json();
    const tasks = data.tasks || [];

    const statusFilter = document.getElementById("filterStatus").value;
    const staffFilter = document
      .getElementById("filterStaff")
      .value.toLowerCase();

    let filtered = tasks;

    if (statusFilter) {
      filtered = filtered.filter((t) => t.status === statusFilter);
    }

    if (staffFilter) {
      filtered = filtered.filter((t) =>
        (t.assignedTo?.name || "").toLowerCase().includes(staffFilter)
      );
    }

    const list = document.getElementById("taskList");

    if (filtered.length === 0) {
      list.innerHTML = "<p>No tasks found.</p>";
      return;
    }

    list.innerHTML = filtered
      .map(
        (t) => `
        <div class="task-item ${t.status}">
          <h3>${escapeHtml(t.title)}</h3>
          <p>${escapeHtml(t.description || "")}</p>

          <small><strong>Assigned To:</strong> ${escapeHtml(
            t.assignedTo?.name || "Unknown"
          )}</small><br/>
          <small><strong>Status:</strong> ${t.status}</small><br/>
          <small><strong>Due:</strong> ${
            t.dueDate
              ? new Date(t.dueDate).toLocaleDateString()
              : "Not set"
          }</small><br/>
          <small><strong>Created:</strong> ${new Date(
            t.createdAt
          ).toLocaleString()}</small>

          <div class="task-actions">
            <button onclick='openEdit(${JSON.stringify(t)})'>Edit</button>
            <button class="danger" onclick="deleteTask('${
              t._id
            }')">Delete</button>
          </div>
        </div>
      `
      )
      .join("");
  } catch (err) {
    console.error("Error in loadTasks:", err);
    document.getElementById("taskList").innerHTML =
      "<p>Failed to load tasks.</p>";
  }
}

function openEdit(task) {
  currentTaskId = task._id;

  document.getElementById("editTitle").value = task.title;
  document.getElementById("editDescription").value = task.description || "";
  document.getElementById("editDueDate").value = task.dueDate
    ? task.dueDate.split("T")[0]
    : "";
  document.getElementById("editStatus").value = task.status;

  document.getElementById("editModal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("editModal").classList.add("hidden");
}

async function saveTask() {
  try {
    const title = document.getElementById("editTitle").value;
    const description = document.getElementById("editDescription").value;
    const dueDate = document.getElementById("editDueDate").value;
    const status = document.getElementById("editStatus").value;

    await fetch(`https://localhost:4500/api/tasks/${currentTaskId}/edit`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "CSRF-Token": window.csrfToken
      },
      body: JSON.stringify({ title, description, dueDate, status })
    });

    closeModal();
    loadTasks();
  } catch (err) {
    console.error("Error saving task:", err);
  }
}

async function deleteTask(id) {
  try {
    if (!confirm("Are you sure you want to delete this task?")) return;

    await fetch(`https://localhost:4500/api/tasks/${id}/delete`, {
      method: "POST",
      credentials: "include",
      headers: { "CSRF-Token": window.csrfToken }
    });

    loadTasks();
  } catch (err) {
    console.error("Error deleting task:", err);
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

loadTasks();
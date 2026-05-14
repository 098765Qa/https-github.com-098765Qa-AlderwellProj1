// /public/scripts/admin-documents.js

document.addEventListener("DOMContentLoaded", () => {
  // -----------------------------------------------------
  // SECURE FETCH WRAPPER
  // -----------------------------------------------------
  async function api(url, options = {}) {
    try {
      const res = await fetch(url, {
        credentials: "include",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...(options.headers || {})
        },
        ...options
      });

      return await res.json();
    } catch (err) {
      console.error("API error:", err);
      return { success: false };
    }
  }

  // -----------------------------------------------------
  // SAFE DOM CREATOR
  // -----------------------------------------------------
  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  }

  // -----------------------------------------------------
  // LOAD WORKFLOWS
  // -----------------------------------------------------
  let workflows = [];

  async function loadWorkflows() {
    const data = await api("/api/workflows");
    workflows = data?.workflows || [];
  }

  // -----------------------------------------------------
  // LOAD DOCUMENTS
  // -----------------------------------------------------
  async function loadDocuments() {
    await loadWorkflows();

    const data = await api("/api/documents");
    const docs = data?.documents || [];

    const tbody = document.getElementById("documents-table");
    tbody.innerHTML = "";

    docs.forEach(doc => {
      const tr = document.createElement("tr");

      // Name
      tr.appendChild(el("td", null, doc.name));

      // Type
      tr.appendChild(el("td", null, doc.fileType));

      // Status
      const statusTd = document.createElement("td");
      const badge = el(
        "span",
        `badge badge-${(doc.status || "draft").toLowerCase()}`,
        doc.status || "Draft"
      );
      statusTd.appendChild(badge);
      tr.appendChild(statusTd);

      // Uploaded date
      tr.appendChild(
        el("td", null, new Date(doc.createdAt).toLocaleString())
      );

      // Actions
      const actionsTd = document.createElement("td");
      const actions = el("div", "action-buttons");

      // Preview
      const preview = el("a", "btn-small btn-primary", "Preview");
      preview.href = doc.filePath.replace(/\\/g, "/");
      preview.target = "_blank";

      // Download
      const download = el("a", "btn-small btn-primary", "Download");
      download.href = `/api/documents/download/${doc._id}`;

      // Delete
      const del = el("button", "btn-small btn-danger", "Delete");
      del.addEventListener("click", () => deleteDocument(doc._id));

      // Workflow dropdown
      const select = document.createElement("select");
      const defaultOpt = el("option", null, "Workflow");
      defaultOpt.value = "";
      select.appendChild(defaultOpt);

      workflows.forEach(w => {
        const opt = el("option", null, w.name);
        opt.value = w._id;
        select.appendChild(opt);
      });

      select.addEventListener("change", () =>
        linkWorkflow(doc._id, select.value)
      );

      actions.appendChild(preview);
      actions.appendChild(download);
      actions.appendChild(del);
      actions.appendChild(select);

      actionsTd.appendChild(actions);
      tr.appendChild(actionsTd);

      tbody.appendChild(tr);
    });
  }

  // -----------------------------------------------------
  // UPLOAD DOCUMENT
  // -----------------------------------------------------
  const uploadForm = document.getElementById("uploadForm");
  const uploadResult = document.getElementById("uploadResult");

  uploadForm.addEventListener("submit", async e => {
    e.preventDefault();

    const formData = new FormData(uploadForm);

    const result = await api("/api/documents/upload", {
      method: "POST",
      body: formData
    });

    if (result.success) {
      uploadResult.textContent = "Uploaded successfully!";
      loadDocuments();
    } else {
      uploadResult.textContent = "Upload failed.";
    }
  });

  // -----------------------------------------------------
  // DELETE DOCUMENT
  // -----------------------------------------------------
  async function deleteDocument(id) {
    if (!confirm("Are you sure you want to delete this document?")) return;

    const result = await api(`/api/documents/${id}`, {
      method: "DELETE"
    });

    if (result.success) {
      loadDocuments();
    } else {
      alert("Failed to delete document.");
    }
  }

  // -----------------------------------------------------
  // LINK WORKFLOW
  // -----------------------------------------------------
  async function linkWorkflow(docId, workflowId) {
    if (!workflowId) return;

    const result = await api(`/api/documents/${docId}/link-workflow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId })
    });

    if (result.success) {
      alert("Workflow linked successfully.");
    } else {
      alert("Failed to link workflow.");
    }
  }

  // -----------------------------------------------------
  // INIT
  // -----------------------------------------------------
  loadDocuments();
});
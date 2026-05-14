// -----------------------------
// campaigns.js (FINAL VERSION)
// -----------------------------

let csrfToken = "";

// -----------------------------
// Load CSRF Token
// -----------------------------
async function loadCsrf() {
  try {
    const res = await fetch("/api/csrf-token", { credentials: "include" });
    const data = await res.json();
    csrfToken = data.csrfToken;
  } catch (err) {
    console.error("Failed to load CSRF token", err);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadCsrf(); // MUST load before any POST/PUT
  initCampaignPage();
});

// -----------------------------
// Main Page Logic
// -----------------------------
function initCampaignPage() {
  const campaignsTable = document.getElementById("campaigns-table");
  const workflowViewer = document.getElementById("workflow-viewer");

  // Modal + form elements
  const modal = document.getElementById("campaign-modal");
  const backdrop = document.getElementById("campaign-backdrop");
  const btnOpenModal = document.getElementById("btn-open-create-campaign");
  const btnCloseModal = document.getElementById("btn-close-campaign");
  const btnCancelModal = document.getElementById("btn-cancel-campaign");
  const form = document.getElementById("campaign-form");
  const errorEl = document.getElementById("campaign-error");
  const titleEl = document.getElementById("campaignModalTitle");
  const submitLabelEl = document.getElementById("campaign-submit-label");
  const idInput = document.getElementById("campaign-id");

  let currentMode = "create";

  // -----------------------------
  // Modal Helpers
  // -----------------------------
  function openModal(mode = "create", campaign = null) {
    currentMode = mode;

    if (mode === "create") {
      titleEl.textContent = "Create Campaign";
      submitLabelEl.textContent = "Create";
      idInput.value = "";
      form.reset();
    } else {
      titleEl.textContent = "Edit Campaign";
      submitLabelEl.textContent = "Save Changes";

      idInput.value = campaign._id;
      form.name.value = campaign.name;
      form.product.value = campaign.product;
      form.description.value = campaign.description || "";
      form.startDate.value = new Date(campaign.startDate).toISOString().slice(0, 10);
      form.endDate.value = new Date(campaign.endDate).toISOString().slice(0, 10);
      form.status.value = campaign.status;
    }

    errorEl.hidden = true;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    form.reset();
    idInput.value = "";
    errorEl.hidden = true;
    currentMode = "create";
  }

  btnOpenModal.addEventListener("click", () => openModal("create"));
  btnCloseModal.addEventListener("click", closeModal);
  btnCancelModal.addEventListener("click", closeModal);
  backdrop.addEventListener("click", closeModal);

  // -----------------------------
  // Load Campaigns
  // -----------------------------
  async function loadCampaigns() {
    campaignsTable.innerHTML = `<tr><td colspan="6">Loading campaigns...</td></tr>`;

    try {
      const res = await fetch("/api/campaigns", { credentials: "include" });
      const data = await res.json();

      if (!data.success) throw new Error();

      if (data.campaigns.length === 0) {
        campaignsTable.innerHTML = `<tr><td colspan="6">No campaigns found.</td></tr>`;
        return;
      }

      campaignsTable.innerHTML = "";

      data.campaigns.forEach((campaign) => {
        const tr = document.createElement("tr");
        tr.dataset.campaign = JSON.stringify(campaign);

        tr.innerHTML = `
          <td>${campaign.name}</td>
          <td>${campaign.product}</td>
          <td>${new Date(campaign.startDate).toLocaleDateString()}</td>
          <td>${new Date(campaign.endDate).toLocaleDateString()}</td>
          <td>${campaign.status}</td>
          <td>
            <button class="btn btn-secondary btn-view" data-id="${campaign._id}">View Workflow</button>
            <button class="btn btn-secondary btn-edit" data-id="${campaign._id}">Edit</button>
            ${
              campaign.status !== "Completed"
                ? `<button class="btn btn-secondary btn-archive" data-id="${campaign._id}">Archive</button>`
                : ""
            }
          </td>
        `;

        campaignsTable.appendChild(tr);
      });

      attachTableEvents();
    } catch {
      campaignsTable.innerHTML = `<tr><td colspan="6">Failed to load campaigns.</td></tr>`;
    }
  }

  // -----------------------------
  // Table Button Events
  // -----------------------------
  function attachTableEvents() {
    // View workflow
    document.querySelectorAll(".btn-view").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        workflowViewer.innerHTML = "Loading workflow...";

        try {
          const res = await fetch(`/api/campaigns/${id}`, { credentials: "include" });
          const data = await res.json();

          if (!data.success) throw new Error();

          const workflow = data.campaign.workflowId;

          if (!workflow) {
            workflowViewer.innerHTML = "<p class='muted'>No workflow linked.</p>";
            return;
          }

          workflowViewer.innerHTML = `
            <h3>${workflow.name}</h3>
            <ul>
              ${workflow.steps.map((s) => `<li>${s.name} - ${s.status}</li>`).join("")}
            </ul>
          `;
        } catch {
          workflowViewer.innerHTML = "<p class='muted'>Failed to load workflow.</p>";
        }
      });
    });

    // Edit
    document.querySelectorAll(".btn-edit").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tr = btn.closest("tr");
        const campaign = JSON.parse(tr.dataset.campaign);
        openModal("edit", campaign);
      });
    });

    // Archive
    document.querySelectorAll(".btn-archive").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Archive this campaign?")) return;

        const id = btn.dataset.id;

        try {
          const res = await fetch(`/api/campaigns/archive/${id}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "CSRF-Token": csrfToken
            },
            credentials: "include"
          });

          const data = await res.json();
          if (!data.success) throw new Error();

          loadCampaigns();
        } catch {
          alert("Failed to archive campaign.");
        }
      });
    });
  }

  // -----------------------------
  // Create / Edit Submit
  // -----------------------------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.hidden = true;

    const payload = {
      name: form.name.value.trim(),
      product: form.product.value.trim(),
      description: form.description.value.trim(),
      startDate: form.startDate.value,
      endDate: form.endDate.value,
      status: form.status.value
    };

    // Validate dates
    if (new Date(payload.endDate) < new Date(payload.startDate)) {
      errorEl.textContent = "End date cannot be before start date.";
      errorEl.hidden = false;
      return;
    }

    let url = "/api/campaigns";
    let method = "POST";

    if (currentMode === "edit") {
      url = `/api/campaigns/${idInput.value}`;
      method = "PUT";
    }

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "CSRF-Token": csrfToken
        },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!data.success) {
        errorEl.textContent = data.error || "Request failed.";
        errorEl.hidden = false;
        return;
      }

      closeModal();
      loadCampaigns();
    } catch {
      errorEl.textContent = "Request failed.";
      errorEl.hidden = false;
    }
  });

  // Initial load
  loadCampaigns();
}
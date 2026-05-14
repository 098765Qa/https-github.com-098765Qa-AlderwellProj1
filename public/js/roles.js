document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("deleteModal");
  const modalText = document.getElementById("deleteModalText");
  const deleteForm = document.getElementById("deleteForm");

  document.querySelectorAll("[data-open-delete-modal]").forEach(btn => {
    btn.addEventListener("click", () => {
      const roleId = btn.dataset.roleId;
      const roleName = btn.dataset.roleName;

      modalText.textContent = `Are you sure you want to delete the role "${roleName}"?`;
      deleteForm.action = `/admin/roles/${roleId}?_method=DELETE`;

      modal.removeAttribute("hidden");
    });
  });

  document.querySelector("[data-close-delete-modal]").addEventListener("click", () => {
    modal.setAttribute("hidden", "");
  });
});

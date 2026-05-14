document.addEventListener("DOMContentLoaded", () => {

  // Show invite link
  document.querySelectorAll("[data-show-invite]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const userId = btn.dataset.showInvite;

      const res = await fetch(`/admin/users/invite-link/${userId}`);
      const data = await res.json();

      if (data.inviteLink) {
        const box = document.getElementById(`invite-${userId}`);
        const input = document.getElementById(`invite-input-${userId}`);

        input.value = data.inviteLink;
        box.style.display = "block";
      } else {
        alert("Could not load invite link");
      }
    });
  });

  // Copy invite link
  document.querySelectorAll("[data-copy-invite]").forEach(btn => {
    btn.addEventListener("click", () => {
      const userId = btn.dataset.copyInvite;
      const input = document.getElementById(`invite-input-${userId}`);

      input.select();
      navigator.clipboard.writeText(input.value);
      alert("Invite link copied!");
    });
  });

  // Copy main flash invite link
  const mainCopyBtn = document.getElementById("copyMainInvite");
  if (mainCopyBtn) {
    mainCopyBtn.addEventListener("click", () => {
      const input = document.getElementById("inviteLinkInput");
      input.select();
      navigator.clipboard.writeText(input.value);
      alert("Invite link copied!");
    });
  }

});

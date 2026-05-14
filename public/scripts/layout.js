document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".profile-dropdown").forEach(drop => {
    const btn = drop.querySelector(".profile-btn");
    const menu = drop.querySelector(".profile-menu");
    if (btn && menu) btn.addEventListener("click", () => menu.classList.toggle("open"));
  });
});
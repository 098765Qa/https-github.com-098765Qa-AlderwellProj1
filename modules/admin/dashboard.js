router.get("/", async (req, res) => {
  const userId = req.session.user._id;

  const pendingTasks = await getPendingTasks(userId);

  res.render("admin/dashboard", {
    pendingTasks,
    user: req.session.user
  });
});

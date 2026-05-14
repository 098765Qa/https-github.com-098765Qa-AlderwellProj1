const Task = require('../../../models/Task');
const User = require('../../../models/User');
const { getUserPendingTasks } = require('./taskService');

// ------------------------------------------------------
// MY TASKS — staff sees only their own tasks
// ------------------------------------------------------
exports.getMyTasks = async (req, res) => {
  const userId = req.session.user?._id;

  if (!userId) {
    return res.redirect('/admin/login');
  }

  const tasks = await getUserPendingTasks(userId, 50);

  res.render('admin/tasks/myTasks', {
    tasks,
    user: req.session.user,
    active: "tasks"
  });
};

// ------------------------------------------------------
// ALL TASKS — everyone can view
// ------------------------------------------------------
exports.listAllTasks = async (req, res) => {
  const tasks = await Task.find().sort({ createdAt: -1 }).lean();
  const users = await User.find().lean();

  const userMap = {};
  users.forEach(u => (userMap[u._id.toString()] = u.name));

  tasks.forEach(t => {
    t.staffName = userMap[t.staffId] || 'Unknown';
  });

  res.render('admin/tasks/listTasks', {
    tasks,
    user: req.session.user,
    active: "tasks"
  });
};

// ------------------------------------------------------
// ADD TASK — admin only
// ------------------------------------------------------
exports.showAddTask = async (req, res) => {
  const users = await User.find().lean();
  res.render('admin/tasks/addTask', {
    users,
    user: req.session.user,
    active: "tasks"
  });
};

exports.addTask = async (req, res) => {
  try {
    const { staffId, title, description, status, dueDate } = req.body;

    await Task.create({
      staffId: staffId.toString(),
      title,
      description,
      status,
      dueDate
    });

    res.redirect('/admin/tasks/all');
  } catch (err) {
    console.error('Task creation error:', err);
    res.status(500).send('Failed to create task');
  }
};

// ------------------------------------------------------
// EDIT TASK — admin only
// ------------------------------------------------------
exports.showEditTask = async (req, res) => {
  const taskId = req.params.id;
  const task = await Task.findById(taskId).lean();
  const users = await User.find().lean();

  if (!task) return res.status(404).send('Task not found');

  res.render('admin/tasks/editTask', {
    task,
    users,
    user: req.session.user,
    active: "tasks"
  });
};

exports.updateTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const { staffId, title, description, status, dueDate } = req.body;

    await Task.findByIdAndUpdate(taskId, {
      staffId: staffId.toString(),
      title,
      description,
      status,
      dueDate
    });

    res.redirect('/admin/tasks/all');
  } catch (err) {
    console.error('Task update error:', err);
    res.status(500).send('Failed to update task');
  }
};

// ------------------------------------------------------
// COMPLETE TASK — staff can only complete their own
// ------------------------------------------------------
exports.completeTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const task = await Task.findById(taskId);

    if (!task) return res.status(404).send('Task not found');

    const sessionUser = req.session.user;

    // Staff can only complete their own tasks
    if (
      sessionUser.role !== 'admin' &&
      task.staffId.toString() !== sessionUser._id.toString()
    ) {
      return res.status(403).send('You cannot complete tasks assigned to others.');
    }

    task.status = 'completed';
    await task.save();

    res.redirect(req.get("Referrer") || "/admin/tasks/all");
  } catch (err) {
    console.error('Task complete error:', err);
    res.status(500).send('Failed to complete task');
  }
};

// ------------------------------------------------------
// DELETE TASK — admin only
// ------------------------------------------------------
exports.deleteTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    await Task.findByIdAndDelete(taskId);

    res.redirect(req.get("Referrer") || "/admin/tasks/all");
  } catch (err) {
    console.error('Task delete error:', err);
    res.status(500).send('Failed to delete task');
  }
};

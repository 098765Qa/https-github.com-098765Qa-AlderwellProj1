const Task = require('../../../models/Task');

exports.getUserPendingTasks = async (userId, limit = 5) => {
  if (!userId) return [];

  return Task.find({
    staffId: userId.toString(),
    status: { $in: ['pending', 'in-progress'] }
  })
    .sort({ dueDate: 1, createdAt: -1 })
    .limit(limit)
    .lean();
};

exports.countUserPendingTasks = async (userId) => {
  if (!userId) return 0;

  return Task.countDocuments({
    staffId: userId.toString(),
    status: { $in: ['pending', 'in-progress'] }
  });
};

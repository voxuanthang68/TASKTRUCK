const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const Comment = require('../models/Comment');

// Dashboard tổng quan
exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const isAdmin = req.user.role === 'admin';
    const isManager = req.user.role === 'manager';

    // Filter theo role
    const taskFilter = (isAdmin || isManager) ? {} : { assignee: userId };
    const projectFilter = (isAdmin || isManager) ? {} : { $or: [{ owner: userId }, { 'members.user': userId }] };

    // Thống kê task theo status
    const taskStats = await Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Thống kê task theo priority
    const priorityStats = await Task.aggregate([
      { $match: taskFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Task quá hạn
    const overdueTasks = await Task.countDocuments({
      ...taskFilter,
      status: { $nin: ['done', 'cancelled'] },
      dueDate: { $lt: new Date() }
    });

    // Task sắp đến hạn (7 ngày tới)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const upcomingTasks = await Task.find({
      ...taskFilter,
      status: { $nin: ['done', 'cancelled'] },
      dueDate: { $gte: new Date(), $lte: nextWeek }
    })
      .populate('assignee', 'fullName avatar')
      .populate('project', 'name key')
      .sort({ dueDate: 1 })
      .limit(10);

    // Số lượng tổng quan
    const totalProjects = await Project.countDocuments(projectFilter);
    const activeProjects = await Project.countDocuments({ ...projectFilter, status: 'active' });
    const totalUsers = isAdmin ? await User.countDocuments({ isActive: true }) : 0;

    // Hoạt động gần đây (comments mới nhất)
    const recentActivities = await Comment.find()
      .populate('author', 'fullName avatar')
      .populate({ path: 'task', select: 'title taskCode', populate: { path: 'project', select: 'name' } })
      .sort({ createdAt: -1 })
      .limit(10);

    // Task hoàn thành theo tuần (4 tuần gần nhất)
    const weeklyStats = [];
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (i * 7 + weekStart.getDay()));
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const completed = await Task.countDocuments({
        ...taskFilter,
        status: 'done',
        completedDate: { $gte: weekStart, $lt: weekEnd }
      });
      const created = await Task.countDocuments({
        ...taskFilter,
        createdAt: { $gte: weekStart, $lt: weekEnd }
      });

      weeklyStats.push({
        week: `Tuần ${4 - i}`,
        completed,
        created
      });
    }

    res.json({
      success: true,
      data: {
        stats: {
          totalProjects,
          activeProjects,
          totalUsers,
          totalTasks: taskStats.reduce((sum, s) => sum + s.count, 0),
          overdueTasks,
          tasksByStatus: {
            todo: taskStats.find(s => s._id === 'todo')?.count || 0,
            in_progress: taskStats.find(s => s._id === 'in_progress')?.count || 0,
            review: taskStats.find(s => s._id === 'review')?.count || 0,
            done: taskStats.find(s => s._id === 'done')?.count || 0,
            cancelled: taskStats.find(s => s._id === 'cancelled')?.count || 0
          },
          tasksByPriority: {
            low: priorityStats.find(s => s._id === 'low')?.count || 0,
            medium: priorityStats.find(s => s._id === 'medium')?.count || 0,
            high: priorityStats.find(s => s._id === 'high')?.count || 0,
            critical: priorityStats.find(s => s._id === 'critical')?.count || 0
          }
        },
        upcomingTasks,
        recentActivities,
        weeklyStats
      }
    });
  } catch (error) {
    next(error);
  }
};

// Báo cáo dự án
exports.getProjectReport = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'fullName')
      .populate('members.user', 'fullName avatar');

    if (!project) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy dự án' });
    }

    const tasks = await Task.find({ project: req.params.id })
      .populate('assignee', 'fullName avatar');

    const totalTasks = tasks.length;
    const doneTasks = tasks.filter(t => t.status === 'done').length;
    const overdueTasks = tasks.filter(t => t.isOverdue).length;
    const onTimeRate = doneTasks > 0
      ? Math.round((tasks.filter(t => t.status === 'done' && t.dueDate && t.completedDate <= t.dueDate).length / doneTasks) * 100)
      : 0;

    // Task theo thành viên
    const memberStats = [];
    for (const member of project.members) {
      const memberTasks = tasks.filter(t => t.assignee?._id.toString() === member.user._id.toString());
      memberStats.push({
        user: member.user,
        total: memberTasks.length,
        done: memberTasks.filter(t => t.status === 'done').length,
        inProgress: memberTasks.filter(t => t.status === 'in_progress').length,
        overdue: memberTasks.filter(t => t.isOverdue).length
      });
    }

    res.json({
      success: true,
      data: {
        project,
        summary: {
          totalTasks,
          doneTasks,
          overdueTasks,
          progress: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
          onTimeRate
        },
        memberStats
      }
    });
  } catch (error) {
    next(error);
  }
};

// Năng suất cá nhân
exports.getUserPerformance = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId).populate('department', 'name');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const tasks = await Task.find({ assignee: userId })
      .populate('project', 'name key');

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const overdueTasks = tasks.filter(t => t.isOverdue).length;
    const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;

    res.json({
      success: true,
      data: {
        user,
        performance: {
          totalTasks,
          completedTasks,
          overdueTasks,
          inProgressTasks,
          completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Task quá hạn
exports.getOverdueTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({
      status: { $nin: ['done', 'cancelled'] },
      dueDate: { $lt: new Date() }
    })
      .populate('assignee', 'fullName avatar email')
      .populate('reporter', 'fullName avatar')
      .populate('project', 'name key')
      .sort({ dueDate: 1 });

    res.json({ success: true, data: { tasks, total: tasks.length } });
  } catch (error) {
    next(error);
  }
};

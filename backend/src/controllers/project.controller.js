const Project = require('../models/Project');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const NotificationService = require('../services/notification.service');
const { getPaginationInfo } = require('../utils/pagination');

// Lấy danh sách dự án
exports.getProjects = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, status, priority } = req.query;
    const filter = {};

    // Employee chỉ thấy project mình tham gia
    if (req.user.role === 'employee') {
      filter.$or = [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ];
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { key: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const total = await Project.countDocuments(filter);
    const projects = await Project.find(filter)
      .populate('owner', 'fullName avatar')
      .populate('department', 'name')
      .populate('members.user', 'fullName avatar')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: { projects },
      pagination: getPaginationInfo(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// Tạo dự án
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, key, priority, startDate, endDate, department, members, tags } = req.body;

    const project = await Project.create({
      name,
      description,
      key: key.toUpperCase(),
      priority,
      startDate,
      endDate,
      department,
      owner: req.user._id,
      members: members || [],
      tags
    });

    await project.populate([
      { path: 'owner', select: 'fullName avatar' },
      { path: 'members.user', select: 'fullName avatar' }
    ]);

    // Thông báo cho thành viên
    if (members && members.length > 0) {
      for (const member of members) {
        if (member.user.toString() !== req.user._id.toString()) {
          await NotificationService.create({
            recipient: member.user,
            sender: req.user._id,
            type: 'project_invite',
            title: 'Dự án mới',
            message: `Bạn đã được thêm vào dự án "${name}"`,
            relatedProject: project._id
          });
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Tạo dự án thành công',
      data: { project }
    });
  } catch (error) {
    next(error);
  }
};

// Chi tiết dự án
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'fullName email avatar')
      .populate('department', 'name')
      .populate('members.user', 'fullName email avatar role position');

    if (!project) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    // Lấy thống kê task
    const taskStats = await Task.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const totalTasks = taskStats.reduce((sum, s) => sum + s.count, 0);
    const doneTasks = taskStats.find(s => s._id === 'done')?.count || 0;
    const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    // Cập nhật progress
    if (project.progress !== progress) {
      project.progress = progress;
      await project.save({ validateBeforeSave: false });
    }

    res.json({
      success: true,
      data: {
        project,
        taskStats: {
          total: totalTasks,
          todo: taskStats.find(s => s._id === 'todo')?.count || 0,
          in_progress: taskStats.find(s => s._id === 'in_progress')?.count || 0,
          review: taskStats.find(s => s._id === 'review')?.count || 0,
          done: doneTasks,
          cancelled: taskStats.find(s => s._id === 'cancelled')?.count || 0
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Cập nhật dự án
exports.updateProject = async (req, res, next) => {
  try {
    const { name, description, status, priority, startDate, endDate, tags } = req.body;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { name, description, status, priority, startDate, endDate, tags },
      { new: true, runValidators: true }
    ).populate([
      { path: 'owner', select: 'fullName avatar' },
      { path: 'members.user', select: 'fullName avatar' }
    ]);

    if (!project) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    res.json({
      success: true,
      message: 'Cập nhật dự án thành công',
      data: { project }
    });
  } catch (error) {
    next(error);
  }
};

// Xóa dự án
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    // Xóa tasks liên quan
    await Task.deleteMany({ project: req.params.id });

    res.json({ success: true, message: 'Đã xóa dự án' });
  } catch (error) {
    next(error);
  }
};

// Thêm thành viên vào dự án
exports.addMember = async (req, res, next) => {
  try {
    const { userId, role = 'member' } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    const exists = project.members.find(m => m.user.toString() === userId);
    if (exists) {
      return next(new AppError('Thành viên đã có trong dự án', 400));
    }

    project.members.push({ user: userId, role });
    await project.save();

    // Thông báo
    await NotificationService.create({
      recipient: userId,
      sender: req.user._id,
      type: 'project_invite',
      title: 'Thêm vào dự án',
      message: `Bạn đã được thêm vào dự án "${project.name}"`,
      relatedProject: project._id
    });

    await project.populate('members.user', 'fullName avatar');

    res.json({
      success: true,
      message: 'Thêm thành viên thành công',
      data: { project }
    });
  } catch (error) {
    next(error);
  }
};

// Xóa thành viên khỏi dự án
exports.removeMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    project.members = project.members.filter(
      m => m.user.toString() !== req.params.userId
    );
    await project.save();

    res.json({ success: true, message: 'Đã xóa thành viên khỏi dự án' });
  } catch (error) {
    next(error);
  }
};

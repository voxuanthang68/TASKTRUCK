const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const NotificationService = require('../services/notification.service');
const { getPaginationInfo } = require('../utils/pagination');
const { getIO } = require('../config/socket');

// Lấy danh sách tasks (filter)
exports.getTasks = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, project, status, priority, assignee, search, sortBy = 'createdAt', order = 'desc' } = req.query;
    const filter = {};

    if (project) filter.project = project;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assignee = assignee;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { taskCode: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter)
      .populate('assignee', 'fullName avatar')
      .populate('reporter', 'fullName avatar')
      .populate('project', 'name key')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: { tasks },
      pagination: getPaginationInfo(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// Lấy tasks của tôi
exports.getMyTasks = async (req, res, next) => {
  try {
    const { status, priority } = req.query;
    const filter = { assignee: req.user._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate('project', 'name key')
      .populate('reporter', 'fullName avatar')
      .sort({ dueDate: 1, priority: -1 });

    res.json({ success: true, data: { tasks } });
  } catch (error) {
    next(error);
  }
};

// Lấy tasks theo project (cho Kanban)
exports.getProjectTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ project: req.params.projectId })
      .populate('assignee', 'fullName avatar')
      .populate('reporter', 'fullName avatar')
      .sort({ order: 1, createdAt: -1 });

    // Nhóm theo status cho Kanban
    const kanban = {
      todo: tasks.filter(t => t.status === 'todo'),
      in_progress: tasks.filter(t => t.status === 'in_progress'),
      review: tasks.filter(t => t.status === 'review'),
      done: tasks.filter(t => t.status === 'done')
    };

    res.json({ success: true, data: { tasks, kanban } });
  } catch (error) {
    next(error);
  }
};

// Tạo task
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, project, priority, assignee, startDate, dueDate, estimatedHours, labels, parentTask } = req.body;

    // Verify project exists
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      return next(new AppError('Không tìm thấy dự án', 404));
    }

    const task = await Task.create({
      title,
      description,
      project,
      priority,
      assignee,
      reporter: req.user._id,
      startDate,
      dueDate,
      estimatedHours,
      labels,
      parentTask,
      watchers: assignee ? [req.user._id, assignee] : [req.user._id]
    });

    await task.populate([
      { path: 'assignee', select: 'fullName avatar' },
      { path: 'reporter', select: 'fullName avatar' },
      { path: 'project', select: 'name key' }
    ]);

    // Thông báo cho assignee
    if (assignee && assignee.toString() !== req.user._id.toString()) {
      await NotificationService.create({
        recipient: assignee,
        sender: req.user._id,
        type: 'task_assigned',
        title: 'Công việc mới',
        message: `Bạn được giao công việc "${title}"`,
        relatedTask: task._id,
        relatedProject: project
      });
    }

    res.status(201).json({
      success: true,
      message: 'Tạo công việc thành công',
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// Chi tiết task
exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'fullName email avatar')
      .populate('reporter', 'fullName email avatar')
      .populate('project', 'name key')
      .populate('watchers', 'fullName avatar')
      .populate('parentTask', 'title taskCode')
      .populate({
        path: 'subtasks',
        select: 'title taskCode status priority assignee dueDate',
        populate: { path: 'assignee', select: 'fullName avatar' }
      })
      .populate({
        path: 'attachments',
        populate: { path: 'uploadedBy', select: 'fullName' }
      });

    if (!task) {
      return next(new AppError('Không tìm thấy công việc', 404));
    }

    res.json({ success: true, data: { task } });
  } catch (error) {
    next(error);
  }
};

// Cập nhật task
exports.updateTask = async (req, res, next) => {
  try {
    const { title, description, priority, assignee, startDate, dueDate, estimatedHours, actualHours, labels, status } = req.body;

    const oldTask = await Task.findById(req.params.id);
    if (!oldTask) {
      return next(new AppError('Không tìm thấy công việc', 404));
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (priority) updateData.priority = priority;
    if (assignee !== undefined) updateData.assignee = assignee;
    if (startDate !== undefined) updateData.startDate = startDate;
    if (dueDate !== undefined) updateData.dueDate = dueDate;
    if (estimatedHours !== undefined) updateData.estimatedHours = estimatedHours;
    if (actualHours !== undefined) updateData.actualHours = actualHours;
    if (labels) updateData.labels = labels;
    if (status) {
      updateData.status = status;
      if (status === 'done') updateData.completedDate = new Date();
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    }).populate([
      { path: 'assignee', select: 'fullName avatar' },
      { path: 'reporter', select: 'fullName avatar' },
      { path: 'project', select: 'name key' }
    ]);

    // Thông báo nếu đổi assignee
    if (assignee && assignee !== oldTask.assignee?.toString() && assignee !== req.user._id.toString()) {
      await NotificationService.create({
        recipient: assignee,
        sender: req.user._id,
        type: 'task_assigned',
        title: 'Được giao công việc',
        message: `Bạn được giao công việc "${task.title}"`,
        relatedTask: task._id,
        relatedProject: task.project
      });
    }

    // Thông báo nếu đổi status
    if (status && status !== oldTask.status) {
      const watchers = oldTask.watchers || [];
      for (const watcherId of watchers) {
        if (watcherId.toString() !== req.user._id.toString()) {
          await NotificationService.create({
            recipient: watcherId,
            sender: req.user._id,
            type: 'task_status_changed',
            title: 'Cập nhật trạng thái',
            message: `Công việc "${task.title}" đã chuyển sang ${status}`,
            relatedTask: task._id,
            relatedProject: task.project
          });
        }
      }

      // Emit socket cho Kanban realtime
      try {
        const io = getIO();
        io.emit('task:statusChanged', { taskId: task._id, oldStatus: oldTask.status, newStatus: status, projectId: task.project });
      } catch (e) {}
    }

    res.json({
      success: true,
      message: 'Cập nhật công việc thành công',
      data: { task }
    });
  } catch (error) {
    next(error);
  }
};

// Cập nhật status (Kanban drag)
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { status, order } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return next(new AppError('Không tìm thấy công việc', 404));
    }

    const oldStatus = task.status;
    task.status = status;
    if (order !== undefined) task.order = order;
    if (status === 'done') task.completedDate = new Date();
    await task.save();

    await task.populate([
      { path: 'assignee', select: 'fullName avatar' },
      { path: 'project', select: 'name key' }
    ]);

    // Emit socket
    try {
      const io = getIO();
      io.emit('task:statusChanged', {
        taskId: task._id,
        oldStatus,
        newStatus: status,
        projectId: task.project._id || task.project
      });
    } catch (e) {}

    res.json({ success: true, data: { task } });
  } catch (error) {
    next(error);
  }
};

// Xóa task
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return next(new AppError('Không tìm thấy công việc', 404));
    }
    res.json({ success: true, message: 'Đã xóa công việc' });
  } catch (error) {
    next(error);
  }
};

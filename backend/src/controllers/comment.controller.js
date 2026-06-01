const Comment = require('../models/Comment');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const NotificationService = require('../services/notification.service');

// Lấy comments theo task
exports.getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId, parentComment: null })
      .populate('author', 'fullName avatar')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'fullName avatar' },
        options: { sort: { createdAt: 1 } }
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { comments } });
  } catch (error) {
    next(error);
  }
};

// Tạo comment
exports.createComment = async (req, res, next) => {
  try {
    const { content, parentComment } = req.body;
    const taskId = req.params.taskId;

    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Không tìm thấy công việc', 404));
    }

    const comment = await Comment.create({
      content,
      task: taskId,
      author: req.user._id,
      parentComment
    });

    await comment.populate('author', 'fullName avatar');

    // Thông báo cho assignee và reporter
    const recipients = new Set();
    if (task.assignee) recipients.add(task.assignee.toString());
    if (task.reporter) recipients.add(task.reporter.toString());
    if (task.watchers) task.watchers.forEach(w => recipients.add(w.toString()));
    recipients.delete(req.user._id.toString());

    for (const recipientId of recipients) {
      await NotificationService.create({
        recipient: recipientId,
        sender: req.user._id,
        type: 'task_comment',
        title: 'Bình luận mới',
        message: `${req.user.fullName} đã bình luận trong "${task.title}"`,
        relatedTask: task._id,
        relatedProject: task.project
      });
    }

    res.status(201).json({
      success: true,
      message: 'Thêm bình luận thành công',
      data: { comment }
    });
  } catch (error) {
    next(error);
  }
};

// Sửa comment
exports.updateComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return next(new AppError('Không tìm thấy bình luận', 404));
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return next(new AppError('Bạn chỉ có thể sửa bình luận của mình', 403));
    }

    comment.content = req.body.content;
    comment.isEdited = true;
    await comment.save();

    await comment.populate('author', 'fullName avatar');

    res.json({
      success: true,
      message: 'Cập nhật bình luận thành công',
      data: { comment }
    });
  } catch (error) {
    next(error);
  }
};

// Xóa comment
exports.deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return next(new AppError('Không tìm thấy bình luận', 404));
    }

    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Bạn không có quyền xóa bình luận này', 403));
    }

    // Xóa replies
    await Comment.deleteMany({ parentComment: comment._id });
    await comment.deleteOne();

    res.json({ success: true, message: 'Đã xóa bình luận' });
  } catch (error) {
    next(error);
  }
};

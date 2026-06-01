const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');

class NotificationService {
  // Tạo thông báo và gửi realtime
  static async create({ recipient, sender, type, title, message, relatedTask, relatedProject }) {
    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      relatedTask,
      relatedProject
    });

    // Populate sender info
    await notification.populate('sender', 'fullName avatar');

    // Emit realtime event
    try {
      const io = getIO();
      io.to(`user_${recipient}`).emit('notification:new', notification);
    } catch (err) {
      console.error('Socket emit error:', err.message);
    }

    return notification;
  }

  // Lấy thông báo của user
  static async getUserNotifications(userId, page = 1, limit = 20) {
    const total = await Notification.countDocuments({ recipient: userId });
    const notifications = await Notification.find({ recipient: userId })
      .populate('sender', 'fullName avatar')
      .populate('relatedTask', 'title taskCode')
      .populate('relatedProject', 'name key')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return { notifications, total };
  }

  // Đếm chưa đọc
  static async getUnreadCount(userId) {
    return await Notification.countDocuments({ recipient: userId, isRead: false });
  }

  // Đánh dấu đã đọc
  static async markAsRead(notificationId, userId) {
    return await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
  }

  // Đánh dấu tất cả đã đọc
  static async markAllAsRead(userId) {
    return await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
  }
}

module.exports = NotificationService;

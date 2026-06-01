const express = require('express');
const router = express.Router();
const NotificationService = require('../services/notification.service');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = await NotificationService.getUserNotifications(req.user._id, parseInt(page), parseInt(limit));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await NotificationService.getUnreadCount(req.user._id);
    res.json({ success: true, data: { count } });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await NotificationService.markAsRead(req.params.id, req.user._id);
    res.json({ success: true, data: { notification } });
  } catch (err) {
    next(err);
  }
});

router.put('/read-all', async (req, res, next) => {
  try {
    await NotificationService.markAllAsRead(req.user._id);
    res.json({ success: true, message: 'Đã đánh dấu đọc tất cả' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

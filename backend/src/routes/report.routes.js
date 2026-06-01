const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.use(auth);

router.get('/dashboard', reportController.getDashboard);
router.get('/user/:id/performance', reportController.getUserPerformance);

// Manager & Admin
router.use(roleGuard('admin', 'manager'));
router.get('/project/:id', reportController.getProjectReport);
router.get('/overdue-tasks', reportController.getOverdueTasks);

module.exports = router;

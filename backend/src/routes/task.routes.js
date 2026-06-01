const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.use(auth);

router.get('/my-tasks', taskController.getMyTasks);
router.get('/project/:projectId', taskController.getProjectTasks);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTask);

router.post('/', roleGuard('admin', 'manager'), taskController.createTask);
router.put('/:id', taskController.updateTask);
router.put('/:id/status', taskController.updateTaskStatus);
router.delete('/:id', roleGuard('admin', 'manager'), taskController.deleteTask);

module.exports = router;

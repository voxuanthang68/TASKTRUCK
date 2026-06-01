const express = require('express');
const router = express.Router();
const projectController = require('../controllers/project.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.use(auth);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProject);

// Create
router.post('/', roleGuard('admin', 'manager'), projectController.createProject);

// Update/Delete (Owner/Admin)
router.put('/:id', projectController.updateProject);
router.delete('/:id', roleGuard('admin'), projectController.deleteProject);

// Members
router.post('/:id/members', projectController.addMember);
router.delete('/:id/members/:userId', projectController.removeMember);

module.exports = router;

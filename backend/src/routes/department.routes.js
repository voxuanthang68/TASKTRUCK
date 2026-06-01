const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.use(auth);

router.get('/', departmentController.getDepartments);
router.get('/:id', departmentController.getDepartment);

// Admin only
router.post('/', roleGuard('admin'), departmentController.createDepartment);
router.put('/:id', roleGuard('admin'), departmentController.updateDepartment);
router.delete('/:id', roleGuard('admin'), departmentController.deleteDepartment);

// Admin & Manager
router.post('/:id/members', roleGuard('admin', 'manager'), departmentController.addMember);
router.delete('/:id/members/:userId', roleGuard('admin', 'manager'), departmentController.removeMember);

module.exports = router;

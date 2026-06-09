const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');
const upload = require('../middleware/upload');

router.use(auth);

router.put('/:id/avatar', upload.single('avatar'), userController.uploadAvatar);
router.get('/:id', userController.getUser);
router.put('/:id', userController.updateUser);

// Admin only - create user
router.post('/', roleGuard('admin'), userController.createUser);

// Admin & Manager
router.get('/', roleGuard('admin', 'manager'), userController.getUsers);

// Admin only
router.delete('/:id', roleGuard('admin'), userController.deleteUser);

module.exports = router;

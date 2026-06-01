const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const roleGuard = require('../middleware/roleGuard');

router.post('/login', authController.login);
router.post('/register', authController.publicRegister);
router.post('/refresh-token', authController.refreshToken);

// Require auth
router.use(auth);
router.get('/me', authController.getMe);
router.put('/change-password', authController.changePassword);
router.post('/logout', authController.logout);

// Admin only
router.post('/admin/register', roleGuard('admin'), authController.register);

module.exports = router;

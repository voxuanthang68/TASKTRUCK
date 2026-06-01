const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const auth = async (req, res, next) => {
  try {
    let token;

    // Lấy token từ Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Vui lòng đăng nhập để truy cập', 401));
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Tìm user
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('Người dùng không tồn tại', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Tài khoản đã bị vô hiệu hóa', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Token không hợp lệ', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token đã hết hạn', 401));
    }
    next(error);
  }
};

module.exports = auth;

const User = require('../models/User');
const AppError = require('../utils/AppError');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');

// Đăng nhập
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Vui lòng nhập email và mật khẩu', 400));
    }

    // Tìm user kèm password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new AppError('Email hoặc mật khẩu không đúng', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Tài khoản đã bị vô hiệu hóa', 401));
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Email hoặc mật khẩu không đúng', 401));
    }

    // Tạo tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Lưu refresh token
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        user: user.toJSON(),
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// Đăng ký công khai
exports.publicRegister = async (req, res, next) => {
  try {
    const { fullName, email, password, phone, position } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email đã được sử dụng', 400));
    }

    const user = await User.create({
      fullName,
      email,
      password,
      role: 'employee',
      phone,
      position
    });

    res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// Đăng ký (Admin tạo user)
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, password, role, department, phone, position } = req.body;

    // Kiểm tra email tồn tại
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email đã được sử dụng', 400));
    }

    const user = await User.create({
      fullName,
      email,
      password,
      role: role || 'employee',
      department,
      phone,
      position
    });

    res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// Refresh Token
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return next(new AppError('Refresh token là bắt buộc', 400));
    }

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== refreshToken) {
      return next(new AppError('Refresh token không hợp lệ', 401));
    }

    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    next(new AppError('Refresh token không hợp lệ hoặc đã hết hạn', 401));
  }
};

// Lấy thông tin user hiện tại
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('department', 'name');
    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// Đổi mật khẩu
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return next(new AppError('Vui lòng nhập mật khẩu hiện tại và mật khẩu mới', 400));
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return next(new AppError('Mật khẩu hiện tại không đúng', 400));
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Đổi mật khẩu thành công'
    });
  } catch (error) {
    next(error);
  }
};

// Đăng xuất
exports.logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    res.json({
      success: true,
      message: 'Đăng xuất thành công'
    });
  } catch (error) {
    next(error);
  }
};

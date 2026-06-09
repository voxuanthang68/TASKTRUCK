const User = require('../models/User');
const Department = require('../models/Department');
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const { getPaginationInfo } = require('../utils/pagination');

// Lấy danh sách users
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, role, department, isActive } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: { users },
      pagination: getPaginationInfo(total, page, limit)
    });
  } catch (error) {
    next(error);
  }
};

// Tạo user (admin)
exports.createUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role = 'employee', department, position, phone } = req.body;

    if (!fullName || !email || !password) {
      return next(new AppError('Vui lòng cung cấp họ tên, email và mật khẩu', 400));
    }

    // Kiểm tra email tồn tại
    const exists = await User.findOne({ email });
    if (exists) {
      return next(new AppError('Email đã được sử dụng', 400));
    }

    // Validate department if provided
    let departmentId = undefined;
    if (department) {
      if (!mongoose.Types.ObjectId.isValid(department)) {
        return next(new AppError('Department ID không hợp lệ', 400));
      }
      const dept = await Department.findById(department);
      if (!dept) {
        return next(new AppError('Phòng ban không tồn tại', 400));
      }
      departmentId = dept._id;
    }

    const user = await User.create({ fullName, email, password, role, department: departmentId || null, position, phone });

    // Nếu có department, update user reference handled by create

    res.status(201).json({
      success: true,
      message: 'Tạo người dùng thành công',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// Lấy chi tiết user
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('department', 'name');
    if (!user) {
      return next(new AppError('Không tìm thấy người dùng', 404));
    }
    res.json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
};

// Cập nhật user
exports.updateUser = async (req, res, next) => {
  try {
    const { fullName, phone, position, role, department, isActive } = req.body;
    const updateData = {};

    if (fullName) updateData.fullName = fullName;
    if (phone !== undefined) updateData.phone = phone;
    if (position !== undefined) updateData.position = position;

    // Chỉ Admin mới được đổi role và department
    if (req.user.role === 'admin') {
      if (role) updateData.role = role;
      if (department !== undefined) updateData.department = department;
      if (isActive !== undefined) updateData.isActive = isActive;
    }

    const user = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    }).populate('department', 'name');

    if (!user) {
      return next(new AppError('Không tìm thấy người dùng', 404));
    }

    res.json({
      success: true,
      message: 'Cập nhật thành công',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

// Vô hiệu hóa user (soft delete)
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!user) {
      return next(new AppError('Không tìm thấy người dùng', 404));
    }
    res.json({
      success: true,
      message: 'Đã vô hiệu hóa tài khoản'
    });
  } catch (error) {
    next(error);
  }
};

// Upload avatar
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Vui lòng chọn ảnh', 400));
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { avatar: avatarUrl },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Cập nhật avatar thành công',
      data: { avatar: user.avatar }
    });
  } catch (error) {
    next(error);
  }
};

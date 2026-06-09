const Department = require('../models/Department');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Lấy danh sách phòng ban
exports.getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true })
      .populate('manager', 'fullName email avatar')
      .populate('members', 'fullName email avatar role position')
      .sort({ name: 1 });

    res.json({ success: true, data: { departments } });
  } catch (error) {
    next(error);
  }
};

// Tạo phòng ban
exports.createDepartment = async (req, res, next) => {
  try {
    const { name, description, manager } = req.body;

    const department = await Department.create({ name, description, manager });

    // Nếu có manager, cập nhật department cho user đó
    if (manager) {
      await User.findByIdAndUpdate(manager, { department: department._id });
    }

    await department.populate('manager', 'fullName email avatar');

    res.status(201).json({
      success: true,
      message: 'Tạo phòng ban thành công',
      data: { department }
    });
  } catch (error) {
    next(error);
  }
};

// Chi tiết phòng ban
exports.getDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id)
      .populate('manager', 'fullName email avatar role position')
      .populate('members', 'fullName email avatar role position');

    if (!department) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    res.json({ success: true, data: { department } });
  } catch (error) {
    next(error);
  }
};

// Cập nhật phòng ban
exports.updateDepartment = async (req, res, next) => {
  try {
    const { name, description, manager } = req.body;

    // Lấy department cũ để so sánh manager trước khi cập nhật
    const oldDepartment = await Department.findById(req.params.id);
    if (!oldDepartment) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    const oldManagerId = oldDepartment.manager ? oldDepartment.manager.toString() : null;

    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, description, manager },
      { new: true, runValidators: true }
    ).populate('manager', 'fullName email avatar');

    if (!department) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    // Nếu manager thay đổi, cập nhật trường `department` trên user tương ứng
    try {
      // Nếu có old manager khác với manager mới -> unset department cho old manager
      if (oldManagerId && (!manager || oldManagerId !== manager)) {
        await User.findByIdAndUpdate(oldManagerId, { department: null });
      }

      // Nếu có manager mới, cập nhật field department cho user đó
      if (manager) {
        await User.findByIdAndUpdate(manager, { department: department._id });
      }
    } catch (e) {
      // Không block khi cập nhật user thất bại, chỉ log
      console.error('Failed to sync manager department on users', e);
    }

    res.json({
      success: true,
      message: 'Cập nhật phòng ban thành công',
      data: { department }
    });
  } catch (error) {
    next(error);
  }
};

// Xóa phòng ban (soft delete)
exports.deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!department) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    res.json({ success: true, message: 'Đã xóa phòng ban' });
  } catch (error) {
    next(error);
  }
};

// Thêm thành viên
exports.addMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const department = await Department.findById(req.params.id);

    if (!department) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    if (department.members.includes(userId)) {
      return next(new AppError('Thành viên đã có trong phòng ban', 400));
    }

    department.members.push(userId);
    await department.save();

    // Cập nhật department cho user
    await User.findByIdAndUpdate(userId, { department: department._id });

    await department.populate('members', 'fullName email avatar role position');

    res.json({
      success: true,
      message: 'Thêm thành viên thành công',
      data: { department }
    });
  } catch (error) {
    next(error);
  }
};

// Xóa thành viên
exports.removeMember = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return next(new AppError('Không tìm thấy phòng ban', 404));
    }

    department.members = department.members.filter(
      m => m.toString() !== req.params.userId
    );
    await department.save();

    // Xóa department ref cho user
    await User.findByIdAndUpdate(req.params.userId, { department: null });

    res.json({
      success: true,
      message: 'Đã xóa thành viên khỏi phòng ban'
    });
  } catch (error) {
    next(error);
  }
};

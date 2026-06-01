const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tên phòng ban là bắt buộc'],
    unique: true,
    trim: true,
    maxlength: [100, 'Tên phòng ban tối đa 100 ký tự']
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Virtual: đếm số thành viên
departmentSchema.virtual('memberCount').get(function() {
  return this.members ? this.members.length : 0;
});

departmentSchema.set('toJSON', { virtuals: true });
departmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Department', departmentSchema);

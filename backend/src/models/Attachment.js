const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: [true, 'Tên file là bắt buộc'],
    trim: true
  },
  fileUrl: {
    type: String,
    required: [true, 'URL file là bắt buộc']
  },
  fileType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null
  },
  comment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  }
}, {
  timestamps: true
});

attachmentSchema.index({ task: 1 });
attachmentSchema.index({ comment: 1 });

module.exports = mongoose.model('Attachment', attachmentSchema);

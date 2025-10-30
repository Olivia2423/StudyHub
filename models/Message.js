const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  content: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  author: {
    type: String, // Firebase UID
    required: true
  },
  studyGroup: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudyGroup',
    required: true
  },
  // File attachments
  attachments: [{
    filename: String,
    originalName: String,
    filePath: String,
    fileType: String,
    fileSize: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  messageType: {
    type: String,
    enum: ['text', 'file', 'image', 'mixed'],
    default: 'text'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  // Audit fields for edits/deletions
  editedAt: { type: Date },
  editedBy: { type: String }, // Firebase UID
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: String }, // Firebase UID
  deleteReason: { type: String, trim: true }
});

// Index for efficient querying
messageSchema.index({ studyGroup: 1, createdAt: -1 });
// Text index for searching content and attachment names
try {
  messageSchema.index({ content: 'text', 'attachments.originalName': 'text' });
} catch (e) {
  // noop
}

module.exports = mongoose.model('Message', messageSchema);

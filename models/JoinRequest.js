const mongoose = require('mongoose');

const joinRequestSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  }, // Can be ObjectId or Firebase UID string
  
  userName: {
    type: String,
    default: ''
  }, // Store user name for display
  
  userEmail: {
    type: String,
    default: ''
  }, // Store user email for display
  
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudyGroup',
    required: true
  },
  
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  
  requestedAt: {
    type: Date,
    default: Date.now
  },
  
  reviewedAt: {
    type: Date
  },
  
  reviewedBy: {
    type: mongoose.Schema.Types.Mixed
  }, // Can be ObjectId or Firebase UID string
  
  rejectionReason: {
    type: String,
    default: ''
  }
});

// Prevent duplicate pending requests
joinRequestSchema.index({ userId: 1, groupId: 1, status: 1 }, { 
  unique: true,
  partialFilterExpression: { status: 'pending' }
});

module.exports = mongoose.model('JoinRequest', joinRequestSchema);


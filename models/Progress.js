const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  userId: {
    type: String, // Firebase UID
    required: true,
    unique: true
  },
  goalMinutesPerWeek: {
    type: Number,
    default: 300,
    min: 1
  },
  sessionsCompleted: {
    type: Number,
    default: 0,
    min: 0
  },
  totalMinutes: {
    type: Number,
    default: 0,
    min: 0
  },
  streakDays: {
    type: Number,
    default: 0,
    min: 0
  },
  lastStudyDate: {
    type: String, // ISO date string
    default: null
  },
  logs: [{
    date: {
      type: Date,
      required: true
    },
    minutes: {
      type: Number,
      required: true,
      min: 1
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
progressSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Index for efficient querying by userId
progressSchema.index({ userId: 1 });

module.exports = mongoose.model('Progress', progressSchema);

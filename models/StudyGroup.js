const mongoose = require('mongoose');

const studyGroupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  course: {
    type: String,
    required: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  maxParticipants: {
    type: Number,
    default: 10
  },
  description: String,
  createdAt: {
    type: Date,
    default: Date.now
  },
  sessions: [{
    date: Date,
    location: String,
    description: String
  }]
});

module.exports = mongoose.model('StudyGroup', studyGroupSchema);
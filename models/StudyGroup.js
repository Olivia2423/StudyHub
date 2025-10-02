const mongoose = require('mongoose');

const studyGroupSchema = new mongoose.Schema({
  // display name of the group
  name: { type: String, required: true, trim: true },

  // NEW fields for your issue
  courseName: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  maxParticipants: { type: Number, required: true, min: 1, default: 10 },
  studyTimePeriod: {
    type: String,
    enum: ['Morning', 'Afternoon', 'Evening', 'Flexible'],
    default: 'Flexible'
  },

  // existing relations
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  sessions: [{
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dateTime: { type: Date, required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StudyGroup', studyGroupSchema);

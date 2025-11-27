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

  // existing relations - support both ObjectIds and Firebase UIDs
  creator: { 
    type: mongoose.Schema.Types.Mixed, 
    required: true 
  }, // Can be ObjectId or Firebase UID string
  members: [{ 
    type: mongoose.Schema.Types.Mixed 
  }], // Array of ObjectIds or Firebase UIDs

  sessions: [{
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dateTime: { type: Date, required: true },
    creator: { type: String, required: true }, // Firebase UID
    attendees: [{ type: String }], // Array of Firebase UIDs
    createdAt: { type: Date, default: Date.now }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StudyGroup', studyGroupSchema);

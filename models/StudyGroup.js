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

  /**
   * Existing relations – this branch supports both ObjectIds and Firebase UIDs.
   * Because of that, populate('creator') may fail when it's a string UID.
   * We add creatorName as a reliable fallback for UI display.
   */
  creator: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  }, // Can be ObjectId or Firebase UID string

  // Fallback display name for owner if creator is a string (non-populatable)
  creatorName: { type: String },

  members: [{
    type: mongoose.Schema.Types.Mixed
  }], // Array of ObjectIds or Firebase UIDs

  sessions: [{
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    dateTime: { type: Date, required: true },
    location: { type: String, default: '' },       
    creator: { type: String, required: true },     // Firebase UID
    attendees: [{ type: String }],                 // Array of Firebase UIDs
    createdAt: { type: Date, default: Date.now }
  }],
  pinnedResources: {
    type: [{
      title: { type: String, required: true, trim: true },
      url: { type: String, trim: true }, // Optional URL
      note: { type: String, trim: true }, // Optional note (alternative to URL)
      description: { type: String, trim: true, default: '' },
      addedBy: { type: mongoose.Schema.Types.Mixed, required: true }, // Can be ObjectId or Firebase UID
      createdAt: { type: Date, default: Date.now }
    }],
    validate: {
      validator: function(v) {
        return v.length <= 5;
      },
      message: 'Cannot have more than 5 pinned resources'
    }
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StudyGroup', studyGroupSchema);

const mongoose = require('mongoose');

const StudyGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  course: { type: String, required: true },
  members: [{ type: String }],  // Array of user IDs or emails
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StudyGroup', StudyGroupSchema);


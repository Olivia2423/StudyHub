const express = require('express');
const router = express.Router();
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/auth');

// Get all study groups
router.get('/', auth, async (req, res) => {
  try {
    const groups = await StudyGroup.find()
      .populate('creator', 'name')
      .populate('members', 'name');
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching study groups' });
  }
});

// Create a new study group
router.post('/create', auth, async (req, res) => {
  try {
    const { name, course, maxParticipants, description } = req.body;
    const newGroup = new StudyGroup({
      name,
      course,
      creator: req.user.id,
      maxParticipants,
      description,
      members: [req.user.id]
    });
    await newGroup.save();
    res.status(201).json(newGroup);
  } catch (error) {
    console.error("Error in creating group:", error); // <== THIS will log the real problem
    res.status(500).json({ error: 'Error creating study group' });
  }  
});

// Join a study group
router.post('/:groupId/join', auth, async (req, res) => {
  try {
    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    // Only add if userId is defined and not already a member
    if (req.user.userId && !group.members.includes(req.user.userId)) {
      group.members.push(req.user.userId);
      await group.save();
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ error: 'Error joining group' });
  }
});

module.exports = router;
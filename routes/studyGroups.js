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

// Get a specific study group
router.get('/:groupId', auth, async (req, res) => {
  try {
    const group = await StudyGroup.findById(req.params.groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email');
    
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Get user ID from token payload
    const userId = req.user.id || req.user._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Check if user is a member
    const isMember = group.members.some(member => member._id.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    res.json(group);
  } catch (error) {
    console.error('Error fetching study group:', error);
    res.status(500).json({ error: 'Error fetching study group' });
  }
});

// Create a new study group
router.post('/create', auth, async (req, res) => {
  try {
    const { name, course, maxParticipants, description } = req.body;
    
    // Get user ID from token payload
    const userId = req.user.id || req.user._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }
    
    const newGroup = new StudyGroup({
      name,
      course,
      creator: userId,
      maxParticipants,
      description,
      members: [userId]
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

    // Get user ID from token payload
    const userId = req.user.id || req.user._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Only add if not already a member
    if (!group.members.includes(userId)) {
      group.members.push(userId);
      await group.save();
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ error: 'Error joining group' });
  }
});

module.exports = router;
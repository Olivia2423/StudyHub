const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/auth');

// Get messages for a specific study group
router.get('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Get user ID from token payload
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }
    
    // Check if user is a member of the group
    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const isMember = group.members.includes(userId);
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    // Get messages for the group
    const messages = await Message.find({ studyGroup: groupId })
      .populate('author', 'name email')
      .sort({ createdAt: 1 }) // Oldest first
      .limit(100); // Limit to last 100 messages

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Error fetching messages' });
  }
});

// Post a new message to a study group
router.post('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { content } = req.body;

    // Get user ID from token payload
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Validate content
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ error: 'Message too long. Maximum 1000 characters.' });
    }

    // Check if user is a member of the group
    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const isMember = group.members.includes(userId);
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    // Create new message
    const newMessage = new Message({
      content: content.trim(),
      author: userId,
      studyGroup: groupId
    });

    await newMessage.save();

    // Populate author info before sending response
    await newMessage.populate('author', 'name email');

    // Emit the new message to all users in the group room
    const io = req.app.get('io');
    if (io) {
      io.to(groupId).emit('new-message', newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error('Error posting message:', error);
    res.status(500).json({ error: 'Error posting message' });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/firebaseAuth');
const upload = require('../middleware/upload');
const path = require('path');

// Get messages for a specific study group
router.get('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Get user ID from Firebase token
    const userId = req.user.firebaseUid || req.user.userId;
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
      .sort({ createdAt: 1 }) // Oldest first
      .limit(100); // Limit to last 100 messages

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Error fetching messages' });
  }
});

// Post a new message to a study group (with file upload support)
router.post('/:groupId', auth, upload.array('files', 5), async (req, res) => {
  try {
    console.log('📥 Received message request:', { 
      groupId: req.params.groupId, 
      content: req.body.content, 
      filesCount: req.files?.length || 0,
      user: req.user?.email 
    });
    
    const { groupId } = req.params;
    const { content } = req.body;
    const files = req.files || [];

    // Get user ID from Firebase token
    const userId = req.user.firebaseUid || req.user.userId;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Validate that either content or files are provided
    if ((!content || content.trim().length === 0) && files.length === 0) {
      return res.status(400).json({ error: 'Message content or file is required' });
    }

    if (content && content.length > 1000) {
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

    // Process uploaded files
    const attachments = files.map(file => {
      const ext = path.extname(file.originalname).toLowerCase();
      let fileType = 'file';
      
      if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
        fileType = 'image';
      } else if (['.mp4', '.avi', '.mov', '.mp3', '.wav'].includes(ext)) {
        fileType = 'media';
      } else if (['.pdf', '.doc', '.docx', '.txt'].includes(ext)) {
        fileType = 'document';
      }

      return {
        filename: file.filename,
        originalName: file.originalname,
        filePath: `/uploads/messages/${file.filename}`,
        fileType: fileType,
        fileSize: file.size
      };
    });

    // Determine message type
    let messageType = 'text';
    if (files.length > 0 && content && content.trim()) {
      messageType = 'mixed';
    } else if (files.length > 0) {
      const hasImage = attachments.some(att => att.fileType === 'image');
      messageType = hasImage ? 'image' : 'file';
    }

    // Create new message
    const newMessage = new Message({
      content: content ? content.trim() : '',
      author: userId,
      studyGroup: groupId,
      attachments: attachments,
      messageType: messageType
    });

    await newMessage.save();

    // Emit the new message to all users in the group room
    const io = req.app.get('io');
    if (io) {
      // Add author name for display
      const messageWithAuthor = {
        ...newMessage.toObject(),
        authorName: req.user.name || req.user.email?.split('@')[0] || 'User'
      };
      io.to(groupId).emit('new-message', messageWithAuthor);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error('Error posting message:', error);
    
    // Handle multer errors
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files. Maximum 5 files per message.' });
    }
    if (error.message.includes('Invalid file type')) {
      return res.status(400).json({ error: error.message });
    }
    
    res.status(500).json({ error: 'Error posting message' });
  }
});

module.exports = router;

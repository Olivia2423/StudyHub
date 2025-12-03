const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/firebaseAuth');
const upload = require('../middleware/upload');
const path = require('path');

// Search messages within a study group
router.get('/:groupId/search', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { q = '', type, authorId, dateFrom, dateTo, page = 1, pageSize = 20 } = req.query;

    const userId = req.user.firebaseUid || req.user.userId;
    if (!userId) return res.status(401).json({ error: 'Invalid user token' });

    const group = await StudyGroup.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Study group not found' });

    const isMember = group.members.includes(userId);
    if (!isMember) return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });

    const filters = { studyGroup: groupId, isDeleted: { $ne: true } };

    // Keyword over text and attachment names
    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filters.$or = [
        { content: regex },
        { 'attachments.originalName': regex }
      ];
    }

    // Type filter
    if (type) filters.messageType = type;

    // Author filter
    if (authorId) filters.author = authorId;

    // Date range on createdAt
    if (dateFrom || dateTo) {
      filters.createdAt = {};
      if (dateFrom) filters.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filters.createdAt.$lte = new Date(dateTo);
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const sizeNum = Math.max(1, Math.min(100, parseInt(pageSize, 10) || 20));

    const [items, total] = await Promise.all([
      Message.find(filters)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * sizeNum)
        .limit(sizeNum),
      Message.countDocuments(filters)
    ]);

    res.json({ total, items, page: pageNum, pageSize: sizeNum });
  } catch (error) {
    console.error('Error searching messages:', error);
    res.status(500).json({ error: 'Error searching messages' });
  }
});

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

    // Emit the new message to all users in the group room
    const io = req.app.get('io');
    if (io) {
      io.to(groupId).emit('new-message', newMessage);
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

// Edit message content (author within 10 minutes; owners anytime)
router.patch('/:groupId/:messageId', auth, async (req, res) => {
  try {
    const { groupId, messageId } = req.params;
    const { content } = req.body;

    const userId = req.user.firebaseUid || req.user.userId;
    if (!userId) return res.status(401).json({ error: 'Invalid user token' });

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }
    if (content.length > 1000) {
      return res.status(400).json({ error: 'Message too long. Maximum 1000 characters.' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Study group not found' });
    const isMember = group.members.includes(userId);
    if (!isMember) return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });

    const message = await Message.findOne({ _id: messageId, studyGroup: groupId });
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.isDeleted) return res.status(400).json({ error: 'Cannot edit a deleted message' });

    const isOwner = (typeof group.creator === 'string' && group.creator === userId) || (group.creator && group.creator._id && String(group.creator._id) === String(userId));
    const isAuthor = message.author === userId;
    const withinWindow = Date.now() - new Date(message.createdAt).getTime() <= 10 * 60 * 1000;

    if (!(isAuthor && withinWindow) && !isOwner) {
      return res.status(403).json({ error: 'Not allowed to edit this message' });
    }

    message.content = content.trim();
    message.editedAt = new Date();
    message.editedBy = userId;
    await message.save();

    const io = req.app.get('io');
    if (io) io.to(groupId).emit('message-edited', message);

    res.json(message);
  } catch (error) {
    console.error('Error editing message:', error);
    res.status(500).json({ error: 'Error editing message' });
  }
});

// Delete message (author within 10 minutes; owners anytime) - soft delete
router.delete('/:groupId/:messageId', auth, async (req, res) => {
  try {
    const { groupId, messageId } = req.params;
    const { reason } = req.body || {};

    const userId = req.user.firebaseUid || req.user.userId;
    if (!userId) return res.status(401).json({ error: 'Invalid user token' });

    const group = await StudyGroup.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Study group not found' });
    const isMember = group.members.includes(userId);
    if (!isMember) return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });

    const message = await Message.findOne({ _id: messageId, studyGroup: groupId });
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.isDeleted) return res.status(200).json(message);

    const isOwner = (typeof group.creator === 'string' && group.creator === userId) || (group.creator && group.creator._id && String(group.creator._id) === String(userId));
    const isAuthor = message.author === userId;
    const withinWindow = Date.now() - new Date(message.createdAt).getTime() <= 10 * 60 * 1000;

    if (!(isAuthor && withinWindow) && !isOwner) {
      return res.status(403).json({ error: 'Not allowed to delete this message' });
    }

    message.isDeleted = true;
    message.deletedAt = new Date();
    message.deletedBy = userId;
    if (reason && typeof reason === 'string') message.deleteReason = reason.substring(0, 200);
    // Preserve attachments metadata; UI can hide when isDeleted = true
    await message.save();

    const io = req.app.get('io');
    if (io) io.to(groupId).emit('message-deleted', message);

    res.json(message);
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ error: 'Error deleting message' });
  }
});

module.exports = router;

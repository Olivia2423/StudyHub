const express = require('express');
const router = express.Router();
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/auth');

// Get sessions for a specific study group
router.get('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Get user ID from token
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }
    
    // Check if user is a member of the group
    const group = await StudyGroup.findById(groupId)
      .populate('sessions.creator', 'name email')
      .populate('sessions.attendees', 'name email');
      
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const isMember = group.members.includes(userId);
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    // Filter out past sessions and sort by date
    const now = new Date();
    const upcomingSessions = group.sessions
      .filter(session => new Date(session.dateTime) >= now)
      .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

    res.json(upcomingSessions);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Error fetching sessions' });
  }
});

// Create a new session
router.post('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { title, description, dateTime } = req.body;

    // Get user ID from token
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Validate input
    if (!title || !dateTime) {
      return res.status(400).json({ error: 'Title and date/time are required' });
    }

    // Check if date is in the future
    if (new Date(dateTime) <= new Date()) {
      return res.status(400).json({ error: 'Session date must be in the future' });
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

    // Create new session
    const newSession = {
      title: title.trim(),
      description: description ? description.trim() : '',
      dateTime: new Date(dateTime),
      creator: userId,
      attendees: [userId] // Creator automatically attends
    };

    group.sessions.push(newSession);
    await group.save();

    // Get the created session with populated fields
    const updatedGroup = await StudyGroup.findById(groupId)
      .populate('sessions.creator', 'name email')
      .populate('sessions.attendees', 'name email');
    
    const createdSession = updatedGroup.sessions[updatedGroup.sessions.length - 1];

    // Emit real-time update to all group members
    const io = req.app.get('io');
    if (io) {
      io.to(groupId).emit('new-session', createdSession);
    }

    res.status(201).json(createdSession);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Error creating session' });
  }
});

// Update RSVP for a session
router.post('/:groupId/sessions/:sessionId/rsvp', auth, async (req, res) => {
  try {
    const { groupId, sessionId } = req.params;
    const { attending } = req.body; // true for going, false for not going

    // Get user ID from token
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const isMember = group.members.includes(userId);
    if (!isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    const session = group.sessions.id(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Update attendance
    const isCurrentlyAttending = session.attendees.includes(userId);
    
    if (attending && !isCurrentlyAttending) {
      session.attendees.push(userId);
    } else if (!attending && isCurrentlyAttending) {
      session.attendees.pull(userId);
    }

    await group.save();

    // Get updated session with populated fields
    const updatedGroup = await StudyGroup.findById(groupId)
      .populate('sessions.creator', 'name email')
      .populate('sessions.attendees', 'name email');
    
    const updatedSession = updatedGroup.sessions.id(sessionId);

    // Emit real-time RSVP update
    const io = req.app.get('io');
    if (io) {
      io.to(groupId).emit('session-rsvp-update', {
        sessionId,
        session: updatedSession
      });
    }

    res.json(updatedSession);
  } catch (error) {
    console.error('Error updating RSVP:', error);
    res.status(500).json({ error: 'Error updating RSVP' });
  }
});

// Delete a session (creator only)
router.delete('/:groupId/sessions/:sessionId', auth, async (req, res) => {
  try {
    const { groupId, sessionId } = req.params;

    // Get user ID from token
    const userId = req.user.userId || req.user.id || req.user._id;
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const session = group.sessions.id(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Only creator can delete
    if (session.creator.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Only the session creator can delete this session' });
    }

    session.deleteOne();
    await group.save();

    // Emit real-time deletion update
    const io = req.app.get('io');
    if (io) {
      io.to(groupId).emit('session-deleted', { sessionId });
    }

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Error deleting session' });
  }
});

module.exports = router;
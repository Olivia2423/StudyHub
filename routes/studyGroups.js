const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/firebaseAuth');

// LIST groups

router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    const owner = req.query.owner;
    const userId = req.user?.firebaseUid || req.user?.userId;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    if (owner) {
      if (owner === 'me') {
        // Return groups where user is creator OR member
        // Handle both ObjectIds and Firebase UIDs
        query.$or = [
          { creator: userId },
          { creator: mongoose.Types.ObjectId.isValid(userId) ? new mongoose.Types.ObjectId(userId) : userId },
          { members: userId },
          { members: mongoose.Types.ObjectId.isValid(userId) ? new mongoose.Types.ObjectId(userId) : userId }
        ];
      } else {
        query.creator = owner;
      }
    } else {
      // If no owner specified, return all groups (for browsing/joining)
      query = {};
    }

    const groups = await StudyGroup.find(query).lean();

    return res.json(groups);
  } catch (err) {
    console.error('GET /api/study-groups error:', err);
    return res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// Get a specific study group (owner or member can view)
router.get('/:groupId', auth, async (req, res) => {
  try {
    const group = await StudyGroup.findById(req.params.groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email');

    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Get user ID from token payload
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Check if user is owner or member
    const isOwner = String(group.creator?._id || group.creator) === String(userId);
    const isMember = group.members.some(m => String(m?._id || m) === String(userId));

    if (!isOwner && !isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member or owner of this group.' });
    }

    res.json(group);
  } catch (error) {
    console.error('Error fetching study group:', error);
    if (error?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Error fetching study group' });
  }
});

// CREATE group (accepts legacy "course", normalizes userId, returns lean)
router.post('/create', auth, async (req, res) => {
  try {
    const { name, description = '', maxParticipants = 10, studyTimePeriod = 'Flexible' } = req.body;

    // accept both courseName and legacy course
    const courseNameRaw = req.body.courseName ?? req.body.course;
    const courseName = typeof courseNameRaw === 'string' ? courseNameRaw.trim() : '';

    // normalize user id from Firebase token
    const userId = req.user?.firebaseUid || req.user?.userId;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    if (!name || !courseName) {
      return res.status(400).json({ error: 'name and courseName are required' });
    }

    const n = Number(maxParticipants);
    if (!Number.isFinite(n) || n < 1) {
      return res.status(400).json({ error: 'maxParticipants must be a positive number' });
    }

    // 1) save
    const created = await new StudyGroup({
      name: name.trim(),
      courseName,
      description,
      maxParticipants: n,
      studyTimePeriod,
      creator: userId,
      members: [userId],
    }).save();

    // 2) re-query + lean
    const populated = await StudyGroup.findById(created._id).lean();

    // 3) respond
    return res.status(201).json(populated);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    console.error('POST /api/study-groups/create error:', err);
    return res.status(500).json({ error: 'Failed to create group' });
  }
});

// Join a study group
router.post('/:groupId/join', auth, async (req, res) => {
  try {
    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Get user ID from token payload
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Only add if not already a member
    const already = group.members.some(m => String(m) === String(userId));
    if (!already) {
      group.members.push(userId);
      
      // Ensure required fields exist before saving
      if (!group.courseName) {
        group.courseName = group.name || 'General Study Group';
      }
      
      await group.save();
    }

    res.json(group);
  } catch (error) {
    console.error('POST /:groupId/join error:', error);
    if (error?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Error joining group' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const allowed = ['name', 'courseName', 'course', 'description', 'maxParticipants', 'studyTimePeriod'];
    const updates = {};
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    if ('course' in updates && !('courseName' in updates)) {
      updates.courseName = updates.course;
      delete updates.course;
    }

    if ('maxParticipants' in updates) {
      const n = Number(updates.maxParticipants);
      if (!Number.isFinite(n) || n < 1) {
        return res.status(400).json({ error: 'maxParticipants must be a positive number' });
      }
      updates.maxParticipants = n;
    }

    const group = await StudyGroup.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    )
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    if (!group) return res.status(404).json({ error: 'Group not found' });
    return res.json(group);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    console.error('PUT /api/study-groups/:id error:', err);
    return res.status(500).json({ error: 'Failed to update group' });
  }
});

// DELETE group (creator-only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;

    const group = await StudyGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    // Only the creator can delete
    if (String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'You do not have permission to delete this group' });
    }

    await group.deleteOne();
    return res.json({ deleted: true, id: group._id });
  } catch (err) {
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    console.error('DELETE /api/study-groups/:id error:', err);
    return res.status(500).json({ error: 'Failed to delete group' });
  }
});

// REMOVE a member from a group (owner-only), returns updated populated group
router.delete('/:groupId/members/:memberId', auth, async (req, res) => {
  try {
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const { groupId, memberId } = req.params;
    const group = await StudyGroup.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    // Only owner can remove
    if (String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'Only the owner can remove members' });
    }

    // Prevent removing the owner
    if (String(memberId) === String(group.creator)) {
      return res.status(400).json({ error: 'Owner cannot be removed from their own group' });
    }

    // Ensure the user is actually a member
    const isMember = group.members.some(m => String(m) === String(memberId));
    if (!isMember) {
      return res.status(404).json({ error: 'Member not found in this group' });
    }

    // Remove member
    await StudyGroup.updateOne({ _id: groupId }, { $pull: { members: memberId } });

    // Return populated updated group
    const updated = await StudyGroup.findById(groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    return res.json(updated);
  } catch (err) {
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid id' });
    }
    console.error('DELETE /api/study-groups/:groupId/members/:memberId error:', err);
    return res.status(500).json({ error: 'Failed to remove member' });
  }
});

module.exports = router;

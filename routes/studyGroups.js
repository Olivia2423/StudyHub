const express = require('express');
const router = express.Router();
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/auth');

// LIST groups
router.get('/', auth, async (req, res) => {
  try {
    const groups = await StudyGroup.find({})
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();
    return res.json(groups);
  } catch (err) {
    console.error('GET /api/study-groups error:', err);
    return res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// CREATE group (accepts legacy "course", normalizes userId, returns lean)
router.post('/create', auth, async (req, res) => {
  try {
    const { name, description = '', maxParticipants = 10, studyTimePeriod = 'Flexible' } = req.body;

    // accept both courseName and legacy course
    const courseNameRaw = req.body.courseName ?? req.body.course;
    const courseName = typeof courseNameRaw === 'string' ? courseNameRaw.trim() : '';

    // normalize user id from token
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;

    if (!userId) return res.status(401).json({ error: 'Missing/invalid auth token (no user id)' });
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

    // 2) re-query + populate + lean
    const populated = await StudyGroup.findById(created._id)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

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

module.exports = router;

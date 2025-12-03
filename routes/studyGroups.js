const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const StudyGroup = require('../models/StudyGroup');
const auth = require('../middleware/firebaseAuth');

/**
 * Helper: ensure the object we send to the client always has a displayable owner.
 * If creator is a string (Firebase UID), we synthesize { name: creatorName || 'Unknown' }.
 */
function attachCreatorDisplay(group) {
  if (!group) return group;

  // If populated -> creator is an object: {_id, name, email}
  const creatorIsObject = group.creator && typeof group.creator === 'object' && !Array.isArray(group.creator);

  if (creatorIsObject) {
    // Already usable for display
    return group;
  }

  // If it's a string (Firebase UID) -> create a synthetic object
  const creatorName = group.creatorName || 'Unknown';
  group.creator = {
    _id: group.creator,
    name: creatorName,
    email: group.creatorEmail || ''
  };

  return group;
}

/**
 * Normalize member objects so the frontend always receives { _id, name, email }-like structures.
 */
function normalizeMembersDisplay(group) {
  if (!group || !Array.isArray(group.members)) return group;

  group.members = group.members.map(m => {
    if (m && typeof m === 'object' && !Array.isArray(m)) {
      // Already has name/email or is a populated object
      return {
        _id: m._id || m.id || m.uid || m,
        name: m.name || 'Member',
        email: m.email || ''
      };
    }
    // If it is a string, treat it as an id with no extra info
    return {
      _id: m,
      name: 'Member',
      email: ''
    };
  });

  return group;
}

/**
 * Helper: normalize group before sending to client
 */
function normalizeGroupForClient(group) {
  if (!group) return group;
  attachCreatorDisplay(group);
  normalizeMembersDisplay(group);
  return group;
}

/**
 * POST /api/study-groups/create
 * Create a new study group.
 */
router.post('/create', auth, async (req, res) => {
  try {
    const {
      name,
      description = '',
      maxParticipants = 10,
      studyTimePeriod = 'Flexible',
      firstSessionDateTime,
      firstSessionLocation = '',
    } = req.body;

    // accept both courseName and legacy course
    const courseNameRaw = req.body.courseName ?? req.body.course;
    const courseName = typeof courseNameRaw === 'string' ? courseNameRaw.trim() : '';

    // normalize user id from Firebase token
    const userId = req.user?.firebaseUid || req.user?.userId;
    const userDisplayName =
      req.user?.name || req.user?.displayName || req.user?.email || 'Unknown';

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

    // Build initial sessions array (optional first session)
    const sessions = [];
    if (firstSessionDateTime) {
      const dt = new Date(firstSessionDateTime);
      if (Number.isNaN(dt.getTime())) {
        return res.status(400).json({ error: 'Invalid firstSessionDateTime format' });
      }

      sessions.push({
        title: `${name.trim()} - First Session`,
        description: description.trim(),
        dateTime: dt,
        location: firstSessionLocation.trim(),
        creator: String(userId),
        attendees: [String(userId)],
      });
    }

    // 1) save
    const created = await new StudyGroup({
      name: name.trim(),
      courseName,
      description: description.trim(),
      maxParticipants: n,
      studyTimePeriod,
      creator: userId,
      creatorName: userDisplayName,
      members: [userId],
      sessions,
    }).save();

    // 2) re-query + lean and normalize owner display
    let group = await StudyGroup.findById(created._id).lean();
    group = attachCreatorDisplay(group);

    // 3) respond
    return res.status(201).json(group);
  } catch (err) {
    console.error('Error creating study group:', err);
    return res.status(500).json({ error: 'Failed to create group' });
  }
});


/**
 * GET /api/study-groups
 * List groups for the current user (owner or member).
 */
router.get('/', auth, async (req, res) => {
  try {
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const groups = await StudyGroup.find({
      $or: [
        { creator: userId },
        { members: userId }
      ]
    })
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    const normalized = groups.map(g => normalizeGroupForClient(g));
    res.json(normalized);
  } catch (err) {
    console.error('Error fetching study groups:', err);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

/**
 * Get a specific study group (owner or member can view)
 * - Populate attempts are kept, but we still normalize afterward.
 */
router.get('/:groupId', auth, async (req, res) => {
  try {
    let group = await StudyGroup.findById(req.params.groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Get user ID from token payload
    const userId =
      req.user?.userId || req.user?.id || req.user?._id || req.user?.user?.id || req.user?.user?._id;
    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    // Check if user is owner or member
    const isOwner = String(group.creator?._id || group.creator) === String(userId);
    const isMember = (group.members || []).some(m => String(m?._id || m) === String(userId));

    if (!isOwner && !isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }

    // Normalize for client
    group = normalizeGroupForClient(group);

    res.json(group);
  } catch (err) {
    console.error('Error fetching group details:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Failed to fetch group details' });
  }
});

/**
 * PUT /api/study-groups/:groupId
 * Update group basic info (owner only).
 */
router.put('/:groupId', auth, async (req, res) => {
  try {
    const { name, courseName, description, maxParticipants, studyTimePeriod } = req.body;

    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Owner check
    if (String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'Only the owner can update this group' });
    }

    if (name) group.name = name.trim();
    if (courseName) group.courseName = courseName.trim();
    if (typeof description === 'string') group.description = description.trim();

    if (maxParticipants !== undefined) {
      const n = Number(maxParticipants);
      if (!Number.isFinite(n) || n < 1) {
        return res.status(400).json({ error: 'maxParticipants must be a positive number' });
      }
      group.maxParticipants = n;
    }

    if (studyTimePeriod) {
      group.studyTimePeriod = studyTimePeriod;
    }

    await group.save();

    let updated = await StudyGroup.findById(group._id)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error('Error updating group:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Failed to update group' });
  }
});

/**
 * POST /api/study-groups/:groupId/join
 * Join a group (if not full).
 */
router.post('/:groupId/join', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Only add if not already a member
    const already = (group.members || []).some(m => String(m) === String(userId));
    if (!already) {
      group.members.push(userId);

      // Ensure required fields exist
      if (!group.creator) {
        group.creator = userId;
      }

      await group.save();
    }

    let updated = await StudyGroup.findById(groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error('Error joining group:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Failed to join group' });
  }
});

/**
 * POST /api/study-groups/:groupId/leave
 * Leave a group (unless you are the owner).
 */
router.post('/:groupId/leave', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Owner cannot leave their own group
    if (String(group.creator) === String(userId)) {
      return res.status(400).json({ error: 'Owner cannot leave their own group' });
    }

    group.members = (group.members || []).filter(m => String(m) !== String(userId));

    await group.save();

    let updated = await StudyGroup.findById(groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error('Error leaving group:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Failed to leave group' });
  }
});

/**
 * DELETE /api/study-groups/:groupId
 * Delete a group (owner only).
 */
router.delete('/:groupId', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    if (String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'Only the owner can delete this group' });
    }

    await StudyGroup.findByIdAndDelete(groupId);

    res.json({ message: 'Group deleted' });
  } catch (err) {
    console.error('Error deleting group:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid group id' });
    }
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

/**
 * Remove a member (owner only).
 */
router.delete('/:groupId/members/:memberId', auth, async (req, res) => {
  try {
    const { groupId, memberId } = req.params;
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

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
    const wasMember = (group.members || []).some(m => String(m) === String(memberId));
    if (!wasMember) {
      return res.status(400).json({ error: 'User is not a member of this group' });
    }

    group.members = (group.members || []).filter(m => String(m) !== String(memberId));
    await group.save();

    let updated = await StudyGroup.findById(groupId)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error('Error removing member:', err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: 'Invalid id' });
    }
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

/**
 * Add a study session to a group
 * POST /api/study-groups/:groupId/sessions
 */
router.post('/:groupId/sessions', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { title, description = '', dateTime, location = '' } = req.body;

    // Normalize user ID from Firebase token (matches style used elsewhere)
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error('No user ID found in token when creating session:', req.user);
      return res.status(401).json({ error: 'Invalid user token' });
    }

    if (!title || !dateTime) {
      return res.status(400).json({ error: 'title and dateTime are required' });
    }

    const dt = new Date(dateTime);
    if (Number.isNaN(dt.getTime())) {
      return res.status(400).json({ error: 'Invalid dateTime format' });
    }

    // Find group
    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Check if user is owner or member
    const isOwner = String(group.creator?._id || group.creator) === String(userId);
    const isMember = (group.members || []).some(m =>
      String(m?._id || m) === String(userId)
    );

    if (!isOwner && !isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }

    // Create new session
    const newSession = {
      title: title.trim(),
      description: description.trim(),
      dateTime: dt,
      location: location.trim(),
      creator: String(userId),
      attendees: [String(userId)], // creator is first attendee
      createdAt: new Date()
    };

    group.sessions.push(newSession);
    await group.save();

    const createdSession = group.sessions[group.sessions.length - 1];
    return res.status(201).json(createdSession);
  } catch (err) {
    console.error('Error creating session:', err);
    return res.status(500).json({ error: 'Failed to create session' });
  }
});

module.exports = router;

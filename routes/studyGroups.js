const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const StudyGroup = require("../models/StudyGroup");
const JoinRequest = require("../models/JoinRequest");
const auth = require("../middleware/firebaseAuth");

/**
 * Helper: ensure the object we send to the client always has a displayable owner.
 * If creator is a string (Firebase UID), we synthesize { name: creatorName || 'Unknown' }.
 */
function attachCreatorDisplay(group) {
  if (!group) return group;

  // If populated -> creator is an object: {_id, name, email}
  const creatorIsObject =
    group.creator &&
    typeof group.creator === "object" &&
    !Array.isArray(group.creator);

  if (creatorIsObject) {
    // Already usable for display
    return group;
  }

  // If it's a string (Firebase UID) -> create a synthetic object
  const creatorName = group.creatorName || "Unknown";
  group.creator = {
    _id: group.creator,
    name: creatorName,
    email: group.creatorEmail || "",
  };

  return group;
}

/**
 * Normalize member objects so the frontend always receives { _id, name, email }-like structures.
 */
function normalizeMembersDisplay(group) {
  if (!group || !Array.isArray(group.members)) return group;

  group.members = group.members.map((m) => {
    // If object stored in DB with userId + name + email
    if (m && typeof m === "object" && !Array.isArray(m)) {
      return {
        _id: m.userId || m._id || m.id || m.uid,
        name: m.name || "(No name)",
        email: m.email || "",
      };
    }

    // If string ID only
    return {
      _id: m,
      name: "(No name)",
      email: "",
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
router.post("/create", auth, async (req, res) => {
  try {
    const {
      name,
      description = "",
      maxParticipants = 10,
      studyTimePeriod = "Flexible",
      firstSessionDateTime,
      firstSessionLocation = "",
    } = req.body;

    // accept both courseName and legacy course
    const courseNameRaw = req.body.courseName ?? req.body.course;
    const courseName =
      typeof courseNameRaw === "string" ? courseNameRaw.trim() : "";

    // normalize user id from Firebase token
    let userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;
    const userDisplayName =
      req.user?.name || req.user?.displayName || req.user?.email || "Unknown";

    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    // Ensure userId is stored as string for consistency
    userId = String(userId);
    console.log("Creating group with userId:", userId, "type:", typeof userId);

    if (!name || !courseName) {
      return res
        .status(400)
        .json({ error: "name and courseName are required" });
    }

    const n = Number(maxParticipants);
    if (!Number.isFinite(n) || n < 1) {
      return res
        .status(400)
        .json({ error: "maxParticipants must be a positive number" });
    }

    // Build initial sessions array (optional first session)
    const sessions = [];
    if (firstSessionDateTime) {
      const dt = new Date(firstSessionDateTime);
      if (Number.isNaN(dt.getTime())) {
        return res
          .status(400)
          .json({ error: "Invalid firstSessionDateTime format" });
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
      members: [
        {
          userId,
          name: userDisplayName,
          email: req.user?.email || "",
        },
      ],
      sessions,
    }).save();

    // 2) re-query + lean and normalize owner display
    let group = await StudyGroup.findById(created._id).lean();
    group = attachCreatorDisplay(group);

    // 3) respond
    return res.status(201).json(group);
  } catch (err) {
    console.error("Error creating study group:", err);
    return res.status(500).json({ error: "Failed to create group" });
  }
});

/**
 * GET /api/study-groups
 * List groups for the current user (owner or member).
 * Query param ?all=true returns all public groups
 */
router.get("/", auth, async (req, res) => {
  try {
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    // If ?all=true, return all groups (for browsing)
    // Check both 'true' string and boolean true
    const showAll = req.query.all === "true" || req.query.all === true;
    console.log(
      "GET /study-groups - all query param:",
      req.query.all,
      "showAll:",
      showAll
    );

    if (showAll) {
      console.log("Fetching ALL groups for browsing");
      const allGroups = await StudyGroup.find({})
        .populate("creator", "name email")
        .populate("members", "name email")
        .sort({ createdAt: -1 })
        .lean();

      console.log("Found", allGroups.length, "total groups");

      const normalized = allGroups.map((g) => {
        const normalizedGroup = normalizeGroupForClient(g);
        // Add membership info for frontend
        const isOwner =
          String(normalizedGroup.creator?._id || normalizedGroup.creator) ===
          String(userId);
        const isMember = (normalizedGroup.members || []).some(
          (m) => String(m?._id || m) === String(userId)
        );
        return {
          ...normalizedGroup,
          isOwner,
          isMember,
          canJoin: !isOwner && !isMember,
        };
      });

      console.log("Returning", normalized.length, "normalized groups");
      return res.json(normalized);
    }

    // Default: return only user's groups (owner or member)
    console.log("Fetching user groups for userId:", userId);
    console.log("User ID type:", typeof userId, "value:", userId);

    // Convert userId to string for consistent comparison
    const userIdStr = String(userId);

    // Query using $or to find groups where user is creator or member
    // Try both string and original format to handle mixed data
    const groups = await StudyGroup.find({
      $or: [
        { creator: userId },
        { creator: userIdStr },
        { members: userId },
        { members: userIdStr },
      ],
    })
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    console.log("Found", groups.length, "groups for user");
    if (groups.length > 0) {
      console.log(
        "Sample group creator:",
        groups[0].creator,
        "type:",
        typeof groups[0].creator
      );
      console.log("Sample group members:", groups[0].members);
    } else {
      // Debug: Check what groups exist
      const allGroups = await StudyGroup.find({}).limit(3).lean();
      console.log("Sample of all groups in DB:");
      allGroups.forEach((g) => {
        console.log(
          "  Group:",
          g.name,
          "creator:",
          g.creator,
          "members:",
          g.members
        );
      });
    }

    const normalized = groups.map((g) => normalizeGroupForClient(g));
    res.json(normalized);
  } catch (err) {
    console.error("Error fetching study groups:", err);
    res.status(500).json({ error: "Failed to fetch groups" });
  }
});

/**
 * Get a specific study group (anyone can view, but some features require membership)
 * - Populate attempts are kept, but we still normalize afterward.
 */
router.get("/:groupId", auth, async (req, res) => {
  try {
    let group = await StudyGroup.findById(req.params.groupId)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Get user ID from token payload
    const userId =
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;
    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    // Normalize for client
    group = normalizeGroupForClient(group);

    // Note: We allow viewing even if not a member (for join requests)
    // Frontend should handle access control for member-only features

    res.json(group);
  } catch (err) {
    console.error("Error fetching group details:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to fetch group details" });
  }
});

/**
 * PUT /api/study-groups/:groupId
 * Update group basic info (owner only).
 */
router.put("/:groupId", auth, async (req, res) => {
  try {
    const { name, courseName, description, maxParticipants, studyTimePeriod } =
      req.body;

    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Owner check
    if (String(group.creator) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Only the owner can update this group" });
    }

    if (name) group.name = name.trim();
    if (courseName) group.courseName = courseName.trim();
    if (typeof description === "string") group.description = description.trim();

    if (maxParticipants !== undefined) {
      const n = Number(maxParticipants);
      if (!Number.isFinite(n) || n < 1) {
        return res
          .status(400)
          .json({ error: "maxParticipants must be a positive number" });
      }
      group.maxParticipants = n;
    }

    if (studyTimePeriod) {
      group.studyTimePeriod = studyTimePeriod;
    }

    await group.save();

    let updated = await StudyGroup.findById(group._id)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error("Error updating group:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to update group" });
  }
});

/**
 * POST /api/study-groups/:groupId/join
 * Join a group (if not full) - DEPRECATED: Use request-join instead
 */
router.post("/:groupId/join", auth, async (req, res) => {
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
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Only add if not already a member
    const already = (group.members || []).some(
      (m) => String(m) === String(userId)
    );
    if (!already) {
      group.members.push(userId);

      // Ensure required fields exist
      if (!group.creator) {
        group.creator = userId;
      }

      await group.save();
    }

    let updated = await StudyGroup.findById(groupId)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error("Error joining group:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to join group" });
  }
});

// Helper function to validate URL
const isValidUrl = (string) => {
  if (!string || !string.trim()) return false;
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
};

// Add a pinned resource to a study group (MUST be before /:id routes)
router.post('/:groupId/pinned-resources', auth, async (req, res) => {
  console.log('POST /:groupId/pinned-resources route hit', req.params.groupId);
  try {
    const { title, url, note, description } = req.body;
    const userId = req.user?.userId || req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    // Normalize empty strings to null/undefined
    const urlValue = url && url.trim() ? url.trim() : null;
    const noteValue = note && note.trim() ? note.trim() : null;

    // Either URL or note must be provided
    if (!urlValue && !noteValue) {
      return res.status(400).json({ error: 'Either URL or note must be provided' });
    }

    // Validate URL if provided
    if (urlValue && !isValidUrl(urlValue)) {
      return res.status(400).json({ error: 'Invalid URL format. Must be a valid http:// or https:// URL' });
    }

    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(member => 
      member._id ? member._id.toString() === userId.toString() : member.toString() === userId.toString()
    );
    if (!isMember && String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'Only group members can add pinned resources' });
    }

    // Check if already at max (5 resources)
    if (group.pinnedResources && group.pinnedResources.length >= 5) {
      return res.status(400).json({ error: 'Maximum of 5 pinned resources allowed' });
    }

    // Add the resource
    const newResource = {
      title: title.trim(),
      url: urlValue || '',
      note: noteValue || '',
      description: description ? description.trim() : '',
      addedBy: userId
    };

    group.pinnedResources.push(newResource);
    await group.save();

    // Populate and return updated group
    const updated = await StudyGroup.findById(group._id)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .populate('pinnedResources.addedBy', 'name email')
      .lean();

    return res.status(201).json(updated);
  } catch (err) {
    if (err?.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    console.error('POST /api/study-groups/:groupId/pinned-resources error:', err);
    return res.status(500).json({ error: 'Failed to add pinned resource' });
  }
});

// Delete a pinned resource from a study group (MUST be before /:id routes)
router.delete('/:groupId/pinned-resources/:resourceId', auth, async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?.id || req.user?._id;

    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const group = await StudyGroup.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    // Check if user is a member
    const isMember = group.members.some(member => 
      member._id ? member._id.toString() === userId.toString() : member.toString() === userId.toString()
    );
    if (!isMember && String(group.creator) !== String(userId)) {
      return res.status(403).json({ error: 'Only group members can delete pinned resources' });
    }

    // Find the resource
    const resourceIndex = group.pinnedResources.findIndex(
      r => r._id && r._id.toString() === req.params.resourceId
    );

    if (resourceIndex === -1) {
      return res.status(404).json({ error: 'Pinned resource not found' });
    }

    const resource = group.pinnedResources[resourceIndex];
    const isCreator = String(group.creator) === String(userId);
    const isResourceOwner = resource.addedBy && String(resource.addedBy) === String(userId);

    // Only the resource creator or group creator can delete
    if (!isCreator && !isResourceOwner) {
      return res.status(403).json({ error: 'Only the resource creator or group creator can delete this resource' });
    }

    // Remove the resource
    group.pinnedResources.splice(resourceIndex, 1);
    await group.save();

    // Populate and return updated group
    const updated = await StudyGroup.findById(group._id)
      .populate('creator', 'name email')
      .populate('members', 'name email')
      .populate('pinnedResources.addedBy', 'name email')
      .lean();

    return res.json(updated);
  } catch (err) {
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid resource id' });
    }
    console.error('DELETE /api/study-groups/:groupId/pinned-resources/:resourceId error:', err);
    return res.status(500).json({ error: 'Failed to delete pinned resource' });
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

    const updated = normalizeGroupForClient(group);
    res.json(updated);
  } catch (err) {
    console.error("Error updating group:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to update group" });
  }
});

/**
 * POST /api/study-groups/:groupId/request-join
 * Request to join a study group (creates a pending request)
 */
router.post("/:groupId/request-join", auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    console.log("Join request received for group:", groupId);
    console.log("User from token:", req.user);

    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    console.log("User ID extracted:", userId);

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      console.error("Group not found:", groupId);
      return res.status(404).json({ error: "Study group not found" });
    }

    console.log("Group found:", group.name);

    // Check if user is already a member
    const isMember = (group.members || []).some(
      (m) => String(m) === String(userId)
    );
    if (isMember) {
      return res
        .status(400)
        .json({ error: "You are already a member of this group" });
    }

    // Check if group is full
    const currentMembers = (group.members || []).length;
    if (currentMembers >= group.maxParticipants) {
      // Auto-reject with reason
      const rejectedRequest = await new JoinRequest({
        userId,
        groupId,
        status: "rejected",
        requestedAt: new Date(),
        reviewedAt: new Date(),
        reviewedBy: group.creator,
        rejectionReason: "Group is full",
      }).save();

      return res.status(400).json({
        error: "Group is full",
        request: rejectedRequest,
      });
    }

    // Check if there's already a pending request
    const existingRequest = await JoinRequest.findOne({
      userId,
      groupId,
      status: "pending",
    });

    if (existingRequest) {
      return res
        .status(400)
        .json({ error: "You already have a pending request for this group" });
    }

    // Get user info for display
    const userName =
      req.user?.name ||
      req.user?.displayName ||
      req.user?.email?.split("@")[0] ||
      "User";
    const userEmail = req.user?.email || "";

    // Create new join request
    console.log("Creating join request...");
    const joinRequest = await new JoinRequest({
      userId,
      userName,
      userEmail,
      groupId,
      status: "pending",
    }).save();

    console.log("Join request created:", joinRequest._id);

    // Emit Socket.IO event to notify group owner
    const io = req.app.get("io");
    if (io) {
      console.log("Emitting Socket.IO event for new join request");
      io.to(String(groupId)).emit("new-join-request", {
        requestId: joinRequest._id,
        userId,
        groupId,
        requestedAt: joinRequest.requestedAt,
      });
    } else {
      console.warn("Socket.IO not available");
    }

    console.log("Join request successful");
    res.status(201).json(joinRequest);
  } catch (err) {
    console.error("Error creating join request:", err);
    console.error("Error details:", {
      message: err.message,
      code: err.code,
      name: err.name,
      stack: err.stack,
    });
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ error: "You already have a pending request for this group" });
    }
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res
      .status(500)
      .json({ error: `Failed to create join request: ${err.message}` });
  }
});

/**
 * GET /api/study-groups/join-requests/my
 * Get current user's join requests across all groups
 */
router.get("/join-requests/my", auth, async (req, res) => {
  try {
    const userId =
      req.user?.firebaseUid ||
      req.user?.userId ||
      req.user?.id ||
      req.user?._id ||
      req.user?.user?.id ||
      req.user?.user?._id;

    if (!userId) {
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const requests = await JoinRequest.find({ userId })
      .populate("groupId", "name courseName maxParticipants")
      .sort({ requestedAt: -1 })
      .lean();

    const normalizedRequests = requests.map((req) => {
      const group = req.groupId;
      return {
        _id: req._id,
        groupId: String(group?._id || group || req.groupId), // Ensure string format
        groupName: group?.name || "Unknown Group",
        courseName: group?.courseName || "",
        status: req.status,
        requestedAt: req.requestedAt,
        reviewedAt: req.reviewedAt,
        rejectionReason: req.rejectionReason,
      };
    });

    res.json(normalizedRequests);
  } catch (err) {
    console.error("Error fetching user join requests:", err);
    res.status(500).json({ error: "Failed to fetch join requests" });
  }
});

/**
 * GET /api/study-groups/:groupId/join-requests
 * Get all join requests for a group (owner only)
 */
router.get("/:groupId/join-requests", auth, async (req, res) => {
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
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Check if user is the owner
    if (String(group.creator) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Only the group owner can view join requests" });
    }

    // Get all join requests for this group
    const requests = await JoinRequest.find({ groupId })
      .sort({ requestedAt: -1 })
      .lean();

    // Normalize requests for display (user info is already stored in the request)
    const normalizedRequests = requests.map((req) => ({
      ...req,
      user: {
        _id: req.userId,
        name: req.userName || "Unknown",
        email: req.userEmail || "",
      },
    }));

    res.json(normalizedRequests);
  } catch (err) {
    console.error("Error fetching join requests:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to fetch join requests" });
  }
});

/**
 * POST /api/study-groups/:groupId/join-requests/:requestId/approve
 * Approve a join request (owner only)
 */
router.post(
  "/:groupId/join-requests/:requestId/approve",
  auth,
  async (req, res) => {
    try {
      const { groupId, requestId } = req.params;
      const userId =
        req.user?.firebaseUid ||
        req.user?.userId ||
        req.user?.id ||
        req.user?._id ||
        req.user?.user?.id ||
        req.user?.user?._id;

      if (!userId) {
        console.error("No user ID found in token:", req.user);
        return res.status(401).json({ error: "Invalid user token" });
      }

      const group = await StudyGroup.findById(groupId);
      if (!group) {
        return res.status(404).json({ error: "Study group not found" });
      }

      // Check if user is the owner
      if (String(group.creator) !== String(userId)) {
        return res
          .status(403)
          .json({ error: "Only the group owner can approve requests" });
      }

      const joinRequest = await JoinRequest.findById(requestId);
      if (!joinRequest) {
        return res.status(404).json({ error: "Join request not found" });
      }

      if (String(joinRequest.groupId) !== String(groupId)) {
        return res
          .status(400)
          .json({ error: "Request does not belong to this group" });
      }

      if (joinRequest.status !== "pending") {
        return res
          .status(400)
          .json({ error: "Request has already been processed" });
      }

      // Check if group is still not full
      const currentMembers = (group.members || []).length;
      if (currentMembers >= group.maxParticipants) {
        // Auto-reject instead
        joinRequest.status = "rejected";
        joinRequest.reviewedAt = new Date();
        joinRequest.reviewedBy = userId;
        joinRequest.rejectionReason = "Group became full";
        await joinRequest.save();

        return res.status(400).json({
          error: "Group is now full",
          request: joinRequest,
        });
      }

      // Add user to group members
      const requesterId = String(joinRequest.userId);
      const isAlreadyMember = (group.members || []).some(
        (m) => String(m?.userId || m?._id || m) === requesterId
      );

      if (!isAlreadyMember) {
        group.members.push({
          userId: requesterId,
          name: joinRequest.userName || "(No name)",
          email: joinRequest.userEmail || "",
        });
        await group.save();
      }

      // Update request status
      joinRequest.status = "approved";
      joinRequest.reviewedAt = new Date();
      joinRequest.reviewedBy = userId;
      await joinRequest.save();

      // Emit Socket.IO events
      const io = req.app.get("io");
      if (io) {
        // Notify the requester
        io.emit("join-request-approved", {
          requestId: joinRequest._id,
          groupId,
          groupName: group.name,
        });

        // Notify group members
        io.to(String(groupId)).emit("group-member-added", {
          userId: joinRequest.userId,
          groupId,
        });
      }

      res.json({
        message: "Join request approved",
        request: joinRequest,
        group: normalizeGroupForClient(
          await StudyGroup.findById(groupId)
            .populate("creator", "name email")
            .populate("members", "name email")
            .lean()
        ),
      });
    } catch (err) {
      console.error("Error approving join request:", err);
      if (err instanceof mongoose.Error.CastError) {
        return res.status(400).json({ error: "Invalid id" });
      }
      res.status(500).json({ error: "Failed to approve join request" });
    }
  }
);

/**
 * POST /api/study-groups/:groupId/join-requests/:requestId/reject
 * Reject a join request (owner only)
 */
router.post(
  "/:groupId/join-requests/:requestId/reject",
  auth,
  async (req, res) => {
    try {
      const { groupId, requestId } = req.params;
      const { reason } = req.body; // Optional rejection reason
      const userId =
        req.user?.firebaseUid ||
        req.user?.userId ||
        req.user?.id ||
        req.user?._id ||
        req.user?.user?.id ||
        req.user?.user?._id;

      if (!userId) {
        console.error("No user ID found in token:", req.user);
        return res.status(401).json({ error: "Invalid user token" });
      }

      const group = await StudyGroup.findById(groupId);
      if (!group) {
        return res.status(404).json({ error: "Study group not found" });
      }

      // Check if user is the owner
      if (String(group.creator) !== String(userId)) {
        return res
          .status(403)
          .json({ error: "Only the group owner can reject requests" });
      }

      const joinRequest = await JoinRequest.findById(requestId);
      if (!joinRequest) {
        return res.status(404).json({ error: "Join request not found" });
      }

      if (String(joinRequest.groupId) !== String(groupId)) {
        return res
          .status(400)
          .json({ error: "Request does not belong to this group" });
      }

      if (joinRequest.status !== "pending") {
        return res
          .status(400)
          .json({ error: "Request has already been processed" });
      }

      // Update request status
      joinRequest.status = "rejected";
      joinRequest.reviewedAt = new Date();
      joinRequest.reviewedBy = userId;
      if (reason) {
        joinRequest.rejectionReason = reason.trim();
      }
      await joinRequest.save();

      // Emit Socket.IO event to notify the requester
      const io = req.app.get("io");
      if (io) {
        io.emit("join-request-rejected", {
          requestId: joinRequest._id,
          groupId,
          groupName: group.name,
          reason: joinRequest.rejectionReason,
        });
      }

      res.json({
        message: "Join request rejected",
        request: joinRequest,
      });
    } catch (err) {
      console.error("Error rejecting join request:", err);
      if (err instanceof mongoose.Error.CastError) {
        return res.status(400).json({ error: "Invalid id" });
      }
      res.status(500).json({ error: "Failed to reject join request" });
    }
  }
);

/**
 * POST /api/study-groups/:groupId/leave
 * Leave a group (unless you are the owner).
 */
router.post("/:groupId/leave", auth, async (req, res) => {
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
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Owner cannot leave their own group
    if (String(group.creator) === String(userId)) {
      return res
        .status(400)
        .json({ error: "Owner cannot leave their own group" });
    }

    group.members = (group.members || []).filter(
      (m) => String(m) !== String(userId)
    );

    await group.save();

    // Reset any join request for this user & group
    await JoinRequest.updateMany(
      { userId, groupId },
      {
        $set: {
          status: "rejected",
          reviewedAt: new Date(),
          rejectionReason: "User left the group",
        },
      }
    );

    let updated = await StudyGroup.findById(groupId)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error("Error leaving group:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to leave group" });
  }
});

/**
 * DELETE /api/study-groups/:groupId
 * Delete a group (owner only).
 */
router.delete("/:groupId", auth, async (req, res) => {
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
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    if (String(group.creator) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Only the owner can delete this group" });
    }

    await StudyGroup.findByIdAndDelete(groupId);

    res.json({ message: "Group deleted" });
  } catch (err) {
    console.error("Error deleting group:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid group id" });
    }
    res.status(500).json({ error: "Failed to delete group" });
  }
});

/**
 * Remove a member (owner only).
 */
router.delete("/:groupId/members/:memberId", auth, async (req, res) => {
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
      console.error("No user ID found in token:", req.user);
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    // Only owner can remove
    if (String(group.creator) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Only the owner can remove members" });
    }

    // Prevent removing the owner
    if (String(memberId) === String(group.creator)) {
      return res
        .status(400)
        .json({ error: "Owner cannot be removed from their own group" });
    }

    // Ensure the user is actually a member
    const wasMember = (group.members || []).some(
      (m) => String(m) === String(memberId)
    );
    if (!wasMember) {
      return res
        .status(400)
        .json({ error: "User is not a member of this group" });
    }

    group.members = (group.members || []).filter(
      (m) => String(m) !== String(memberId)
    );
    await group.save();

    let updated = await StudyGroup.findById(groupId)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error("Error removing member:", err);
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: "Invalid id" });
    }
    res.status(500).json({ error: "Failed to remove member" });
  }
});

/**
 * Add a study session to a group
 * POST /api/study-groups/:groupId/sessions
 */
router.post("/:groupId/leave", auth, async (req, res) => {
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
      return res.status(401).json({ error: "Invalid user token" });
    }

    const group = await StudyGroup.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    // Owner cannot leave
    if (String(group.creator) === String(userId)) {
      return res
        .status(400)
        .json({ error: "Owner cannot leave their own group" });
    }

    // Remove from members
    group.members = (group.members || []).filter(
      (m) => String(m) !== String(userId)
    );
    await group.save();

    // IMPORTANT: Reset join request so UI does not show "approved"
    await JoinRequest.updateMany(
      { userId: String(userId), groupId: String(groupId) },
      {
        $set: {
          status: "rejected",
          reviewedAt: new Date(),
          rejectionReason: "User left the group",
        },
      }
    );

    // Return updated group (populated)
    let updated = await StudyGroup.findById(groupId)
      .populate("creator", "name email")
      .populate("members", "name email")
      .lean();

    updated = normalizeGroupForClient(updated);

    res.json(updated);
  } catch (err) {
    console.error("Error leaving group:", err);
    res.status(500).json({ error: "Failed to leave group" });
  }
});

module.exports = router;

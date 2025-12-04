import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../config/axios";
import "../App.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [groupNameToJoin, setGroupNameToJoin] = useState("");
  const [joinMessage, setJoinMessage] = useState("");
  const [joinMessageType, setJoinMessageType] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [studyFilter, setStudyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("my"); // 'my' or 'all'
  const [userJoinRequests, setUserJoinRequests] = useState([]);

  // Create form fields
  const [courseName, setCourseName] = useState("");
  const [description, setDescription] = useState("");
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [studyTimePeriod, setStudyTimePeriod] = useState("Flexible");
  const [firstSessionDateTime, setFirstSessionDateTime] = useState("");
  const [firstSessionLocation, setFirstSessionLocation] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    courseName: "",
    description: "",
    maxParticipants: 10,
    studyTimePeriod: "Flexible",
  });

  useEffect(() => {
    const fetchGroups = async () => {
      if (!currentUser) {
        console.error("No authenticated user found");
        setGroupsLoading(false);
        return;
      }

      setGroupsLoading(true);
      try {
        // Fetch groups based on view mode
        const endpoint =
          viewMode === "all" ? "/study-groups/?all=true" : "/study-groups/";
        console.log("Fetching groups from:", endpoint, "viewMode:", viewMode);
        const response = await api.get(endpoint);
        const data = response.data;
        console.log("Fetched groups:", data);
        console.log("Number of groups:", Array.isArray(data) ? data.length : 0);

        // Handle different response formats
        const groupsList = Array.isArray(data) ? data : data.groups || [];
        setGroups(groupsList);
        console.log("Set groups:", groupsList.length);
      } catch (error) {
        console.error("Error fetching groups:", error);
        console.error("Error details:", error?.response?.data);
        setGroups([]); // Set empty array on error
      } finally {
        setGroupsLoading(false);
      }
    };

    const fetchUserJoinRequests = async () => {
      if (!currentUser) return;
      try {
        const { data } = await api.get("/study-groups/join-requests/my");
        setUserJoinRequests(data || []);
      } catch (error) {
        console.error("Error fetching join requests:", error);
      }
    };

    fetchGroups();
    if (viewMode === "all") {
      fetchUserJoinRequests(); // Load join requests to show status
    }
  }, [currentUser, viewMode]);

  const visibleGroups = useMemo(() => {
    let list = Array.isArray(groups) ? [...groups] : [];
    console.log(
      "🔍 Filtering groups. Total:",
      list.length,
      "viewMode:",
      viewMode
    );

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (g) =>
          (g.name || "").toLowerCase().includes(q) ||
          (g.courseName || "").toLowerCase().includes(q)
      );
      console.log("🔍 After search filter:", list.length);
    }
    if (studyFilter !== "All") {
      list = list.filter(
        (g) => (g.studyTimePeriod || "Flexible") === studyFilter
      );
      console.log("🔍 After study filter:", list.length);
    }
    if (sortBy === "newest") {
      list.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    } else if (sortBy === "members") {
      list.sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0));
    } else if (sortBy === "name") {
      list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    console.log("🔍 Final visible groups:", list.length);
    return list;
  }, [groups, searchTerm, studyFilter, sortBy, viewMode]);

  const resetCreateForm = () => {
    setNewGroupName("");
    setCourseName("");
    setDescription("");
    setMaxParticipants(10);
    setStudyTimePeriod("Flexible");
    setFirstSessionDateTime("");
    setFirstSessionLocation("");
  };

  const handleCreateGroup = async () => {
    if (!currentUser) {
      alert("You must be logged in to create a group");
      return;
    }

    if (!newGroupName.trim() || !courseName.trim()) {
      alert("Please enter both Group Name and Course Name.");
      return;
    }
    if (!firstSessionDateTime) {
      alert("Please select a first session date & time.");
      return;
    }

    try {
      const response = await api.post("/study-groups/create", {
        name: newGroupName,
        courseName,
        description,
        maxParticipants: Number(maxParticipants),
        studyTimePeriod,
        firstSessionDateTime,
        firstSessionLocation,
      });

      const created = response.data;

      setGroups((prev) => [created, ...prev]);
      resetCreateForm();
      setShowForm(false);

      // best-effort refresh
      try {
        const refresh = await api.get("/study-groups/");
        const data = refresh.data;
        setGroups(Array.isArray(data) ? data : data.groups || []);
      } catch {}
    } catch (e) {
      console.error("Create request failed:", e);
      alert("Network error while creating group");
    }
  };

  // Delete (creator-only enforced on server)
  const handleDeleteGroup = async (id) => {
    if (!currentUser) {
      alert("You must be logged in to delete a group");
      return;
    }
    if (!window.confirm("Delete this group? This cannot be undone.")) return;

    try {
      await api.delete(`/study-groups/${id}`);

      setGroups((prev) => prev.filter((g) => (g._id || g.id) !== id));
      if (editingId === id) {
        setEditingId(null);
      }
    } catch (e) {
      console.error("Delete request failed:", e);
      alert("Network error while deleting group");
    }
  };

  // ----- INLINE EDIT -----
  const startEdit = (group) => {
    const gid = group._id || group.id;
    setEditingId(gid);
    setEditForm({
      name: group.name || "",
      courseName: group.courseName || "",
      description: group.description || "",
      maxParticipants: group.maxParticipants ?? 10,
      studyTimePeriod: group.studyTimePeriod || "Flexible",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const saveEdit = async (id) => {
    if (!currentUser) {
      alert("You must be logged in to edit a group");
      return;
    }

    try {
      const response = await api.put(`/study-groups/${id}`, {
        name: editForm.name,
        courseName: editForm.courseName,
        description: editForm.description,
        maxParticipants: Number(editForm.maxParticipants),
        studyTimePeriod: editForm.studyTimePeriod,
      });

      const updated = response.data;

      setGroups((prev) =>
        prev.map((g) => ((g._id || g.id) === id ? updated : g))
      );
      setEditingId(null);
    } catch (e) {
      console.error("Update request failed:", e);
      alert("Network error while updating group");
    }
  };

  // Actually join a group by name
  const handleSendJoinRequest = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      setJoinMessage("You must be logged in to join a group.");
      setJoinMessageType("error");
      return;
    }

    if (!groupNameToJoin.trim()) {
      setJoinMessage("Please enter a group name.");
      setJoinMessageType("error");
      return;
    }

    setIsLoading(true);

    try {
      // First, find all groups to search for the one with matching name
      const allGroupsResponse = await api.get("/study-groups/");
      const allGroups = allGroupsResponse.data;
      const targetGroup = allGroups.find(
        (group) =>
          group.name &&
          group.name.toLowerCase() === groupNameToJoin.trim().toLowerCase()
      );

      if (!targetGroup) {
        setJoinMessage(`Group "${groupNameToJoin}" not found.`);
        setJoinMessageType("error");
        setIsLoading(false);
        return;
      }

      // Check if already a member
      const currentUserId = currentUser.uid;
      const isAlreadyMember = targetGroup.members.some(
        (member) => (member._id || member) === currentUserId
      );

      if (isAlreadyMember) {
        setJoinMessage(`You are already a member of "${groupNameToJoin}".`);
        setJoinMessageType("error");
        setIsLoading(false);
        return;
      }

      // Join the group
      await api.post(`/study-groups/${targetGroup._id}/join`);

      // Success! Refresh the groups list
      const refreshResponse = await api.get("/study-groups/");
      const refreshData = refreshResponse.data;
      setGroups(
        Array.isArray(refreshData) ? refreshData : refreshData.groups || []
      );

      setJoinMessage(
        `Successfully joined "${groupNameToJoin}"! You can now access the group discussion.`
      );
      setJoinMessageType("success");
      setGroupNameToJoin("");
    } catch (error) {
      console.error("Error joining group:", error);
      setJoinMessage(`Failed to join group: ${error.message}`);
      setJoinMessageType("error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="dash-hero">
        <div>
          <h2>{viewMode === "all" ? "Browse All Groups" : "Your Study Hub"}</h2>
          <p>
            {viewMode === "all"
              ? "Discover and request to join study groups. Find groups that match your interests."
              : "Manage your groups, track sessions, and collaborate efficiently."}
          </p>
        </div>
        <button className="primary-btn" onClick={() => setShowForm(true)}>
          + Create Group
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="label">Total Groups</div>
          <div className="value">{groups.length}</div>
        </div>
        <div className="stat-card">
          <div className="label">Active This Week</div>
          <div className="value">{Math.min(groups.length, 3)}</div>
        </div>
        <div className="stat-card">
          <div className="label">Sessions Scheduled</div>
          <div className="value">
            {groups.reduce((n, g) => n + (g.sessions?.length || 0), 0)}
          </div>
        </div>
      </div>

      {/* View Mode Toggle */}
      <div
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 16,
          alignItems: "center",
        }}
      >
        <button
          className={
            viewMode === "my" ? "primary-btn btn-sm" : "cancel-btn btn-sm"
          }
          onClick={() => setViewMode("my")}
        >
          My Groups
        </button>
        <button
          className={
            viewMode === "all" ? "primary-btn btn-sm" : "cancel-btn btn-sm"
          }
          onClick={() => setViewMode("all")}
        >
          Browse All Groups
        </button>
      </div>

      <div className="filters-bar">
        <input
          placeholder="Search by group or course"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select
          value={studyFilter}
          onChange={(e) => setStudyFilter(e.target.value)}
        >
          <option>All</option>
          <option>Flexible</option>
          <option>Morning</option>
          <option>Afternoon</option>
          <option>Evening</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="members">Most members</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      <div className="groups-grid">
        {groupsLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="group-card">
              <div
                className="skeleton"
                style={{ height: 20, width: "60%", marginBottom: 10 }}
              ></div>
              <div
                className="skeleton"
                style={{ height: 14, width: "40%", marginBottom: 16 }}
              ></div>
              <div
                className="skeleton"
                style={{ height: 12, width: "100%", marginBottom: 6 }}
              ></div>
              <div
                className="skeleton"
                style={{ height: 12, width: "80%", marginBottom: 12 }}
              ></div>
              <div
                className="skeleton"
                style={{ height: 36, width: "50%", borderRadius: 8 }}
              ></div>
            </div>
          ))
        ) : visibleGroups.length ? (
          visibleGroups.map((group) => {
            const gid = group._id || group.id;

            // In "My Groups" view, user is always a member or owner
            // In "Browse All" view, check the flags from API
            let isOwner, isMember;
            if (viewMode === "my") {
              // For "My Groups", calculate membership from group data
              const userId = currentUser?.uid || currentUser?.id;
              isOwner =
                userId &&
                String(group.creator?._id || group.creator) === String(userId);
              isMember =
                userId &&
                (group.members || []).some(
                  (m) => String(m?._id || m) === String(userId)
                );
            } else {
              // For "Browse All", use flags from API
              isOwner = group.isOwner || false;
              isMember = group.isMember || false;
            }

            const canJoin =
              viewMode === "all" &&
              group.canJoin !== false &&
              !isOwner &&
              !isMember;
            const isFull =
              (group.members?.length || 0) >= (group.maxParticipants || 999);

            // Check if user has a pending request for this group (only in "Browse All" view)
            const userRequest =
              viewMode === "all"
                ? userJoinRequests.find((req) => {
                    const reqGroupId = String(req.groupId || "");
                    const groupId = String(gid || "");
                    return reqGroupId === groupId;
                  })
                : null;
            const requestStatus = userRequest?.status; // 'pending', 'approved', 'rejected'

            return (
              <div
                key={gid}
                className="group-card group-card--link"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/groups/${gid}`)}
                onKeyDown={(e) =>
                  (e.key === "Enter" || e.key === " ") &&
                  navigate(`/groups/${gid}`)
                }
              >
                <h3 className="title">{group.name}</h3>

                {/* Course */}
                <div className="muted">{group.courseName || "—"}</div>

                {/* Members */}
                <div style={{ marginTop: 8 }}>
                  <span className="muted">
                    Members: {group.members?.length || 1}/
                    {group.maxParticipants ?? "-"}
                    {isFull && (
                      <span style={{ color: "#ef4444", marginLeft: 8 }}>
                        • Full
                      </span>
                    )}
                  </span>
                </div>

                {/* Study time */}
                <div style={{ marginTop: 4 }}>
                  <span className="muted">
                    Study time: {group.studyTimePeriod || "Flexible"}
                  </span>
                </div>

                {/* Membership Status */}
                {viewMode === "all" && (
                  <div style={{ marginTop: 8, fontSize: "0.9em" }}>
                    {isOwner && (
                      <span style={{ color: "#10b981" }}>
                        ✓ You own this group
                      </span>
                    )}
                    {isMember && !isOwner && (
                      <span style={{ color: "#10b981" }}>
                        ✓ You're a member
                      </span>
                    )}
                    {canJoin && !isFull && !requestStatus && (
                      <span style={{ color: "#3b82f6" }}>
                        Available to join
                      </span>
                    )}
                    {requestStatus === "pending" && (
                      <span style={{ color: "#fbbf24" }}>
                        ⏳ Request pending
                      </span>
                    )}
                    {requestStatus === "approved" && isMember && (
                      <span style={{ color: "#10b981" }}>
                        ✅ Request approved
                      </span>
                    )}
                    {requestStatus === "rejected" && (
                      <span style={{ color: "#ef4444" }}>
                       
                      </span>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="actions">
                  {isMember || isOwner ? (
                    <>
                      <button
                        className="primary-btn btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.location.href = `/discussion/${gid}`;
                        }}
                      >
                        Discussion
                      </button>
                      {isOwner && (
                        <button
                          className="cancel-btn btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGroup(gid);
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </>
                  ) : (
                    // Only show "Request to Join" buttons in "Browse All" view
                    viewMode === "all" && (
                      <>
                        {!isFull && !requestStatus && (
                          <button
                            className="primary-btn btn-sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await api.post(
                                  `/study-groups/${gid}/request-join`
                                );
                                // Refresh join requests
                                const { data } = await api.get(
                                  "/study-groups/join-requests/my"
                                );
                                setUserJoinRequests(data || []);
                                alert(
                                  "Join request sent! The group owner will review your request."
                                );
                              } catch (error) {
                                const errorMsg =
                                  error?.response?.data?.error ||
                                  "Failed to send join request";
                                alert(errorMsg);
                              }
                            }}
                          >
                            Request to Join
                          </button>
                        )}
                        {requestStatus === "approved" && !isMember && (
                          <button
                            className="primary-btn btn-sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await api.post(
                                  `/study-groups/${gid}/request-join`
                                );
                                const { data } = await api.get(
                                  "/study-groups/join-requests/my"
                                );
                                setUserJoinRequests(data || []);
                                alert("Join request sent!");
                              } catch (error) {
                                alert(
                                  error?.response?.data?.error ||
                                    "Failed to send join request"
                                );
                              }
                            }}
                          >
                            Request to Join
                          </button>
                        )}

                        {requestStatus === "pending" && (
                          <button
                            className="primary-btn btn-sm"
                            disabled
                            style={{ opacity: 0.6 }}
                          >
                            Request Pending
                          </button>
                        )}
                        {requestStatus === "rejected" && (
                          <button
                            className="primary-btn btn-sm"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await api.post(
                                  `/study-groups/${gid}/request-join`
                                );
                                const { data } = await api.get(
                                  "/study-groups/join-requests/my"
                                );
                                setUserJoinRequests(data || []);
                                alert("Join request sent again!");
                              } catch (error) {
                                alert(
                                  error?.response?.data?.error ||
                                    "Failed to send join request"
                                );
                              }
                            }}
                          >
                            Request Again
                          </button>
                        )}
                        <button
                          className="cancel-btn btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/groups/${gid}`);
                          }}
                        >
                          View Details
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div
            className="group-card"
            style={{ gridColumn: "1 / -1", textAlign: "center" }}
          >
            No groups found. Try adjusting filters or create a new group.
          </div>
        )}
      </div>

      <div className="create-group" style={{ marginTop: "24px" }}>
        <h2>Create a New Group</h2>

        {!showForm ? (
          <button className="primary-btn" onClick={() => setShowForm(true)}>
            Create Group
          </button>
        ) : (
          <>
            <input
              type="text"
              className="input-field"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Group Name"
            />
            <input
              type="text"
              className="input-field"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Course Name"
            />
            <textarea
              className="input-field"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
            />
            <input
              type="number"
              min="1"
              className="input-field"
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(e.target.value)}
              placeholder="Max Participants"
            />
            <select
              className="input-field"
              value={studyTimePeriod}
              onChange={(e) => setStudyTimePeriod(e.target.value)}
            >
              <option>Flexible</option>
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Evening</option>
            </select>

            <label className="muted">First Session Date &amp; Time</label>
            <input
              type="datetime-local"
              className="input-field"
              value={firstSessionDateTime}
              onChange={(e) => setFirstSessionDateTime(e.target.value)}
            />

            <label className="muted">First Session Location</label>
            <input
              type="text"
              className="input-field"
              value={firstSessionLocation}
              onChange={(e) => setFirstSessionLocation(e.target.value)}
              placeholder="e.g. Library room 204"
            />

            <div className="form-actions">
              <button className="primary-btn" onClick={handleCreateGroup}>
                Create
              </button>
              <button
                className="cancel-btn"
                onClick={() => {
                  setShowForm(false);
                  resetCreateForm();
                }}
              >
                Cancel
              </button>
            </div>
          </>
        )}

        <hr style={{ margin: "1rem 0" }} />

        <h2>Join an Existing Group</h2>
        {!showJoinForm ? (
          <button className="primary-btn" onClick={() => setShowJoinForm(true)}>
            Join Group
          </button>
        ) : (
          <form onSubmit={handleSendJoinRequest}>
            <input
              type="text"
              className="input-field"
              value={groupNameToJoin}
              onChange={(e) => setGroupNameToJoin(e.target.value)}
              placeholder="Enter group name to join"
              disabled={isLoading}
            />
            <div className="form-actions">
              <button
                type="submit"
                className="primary-btn"
                disabled={isLoading}
              >
                {isLoading ? "Joining..." : "Send Request"}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setShowJoinForm(false);
                  setGroupNameToJoin("");
                  setJoinMessage("");
                }}
                disabled={isLoading}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {joinMessage && (
          <div
            className={`message ${
              joinMessageType === "success" ? "success" : "error"
            }`}
            style={{
              marginTop: "1rem",
              padding: "0.5rem",
              borderRadius: "4px",
              backgroundColor:
                joinMessageType === "success" ? "#d4edda" : "#f8d7da",
              color: joinMessageType === "success" ? "#155724" : "#721c24",
              border: `1px solid ${
                joinMessageType === "success" ? "#c3e6cb" : "#f5c6cb"
              }`,
            }}
          >
            {joinMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../config/axios";
import AddSessionForm from "../components/AddSessionForm";
import io from "socket.io-client";

const GroupDetails = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const socketRef = useRef(null);

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // edit mode
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    courseName: "",
    description: "",
    maxParticipants: 10,
  });
  const [saving, setSaving] = useState(false);

  // show / hide add-session form
  const [showAddSession, setShowAddSession] = useState(false);

  // Join request state
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [userRequestStatus, setUserRequestStatus] = useState(null); // 'pending', 'approved', 'rejected', or null

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      const { data } = await api.get(`/study-groups/${groupId}`);
      setGroup(data);
      setForm({
        name: data?.name || "",
        courseName: data?.courseName || "",
        description: data?.description || "",
        maxParticipants: data?.maxParticipants ?? 10,
      });
      // Load join requests and user status after group is loaded
      await Promise.all([loadJoinRequests(data), loadUserRequestStatus()]);
    } catch (e) {
      setErr(e?.response?.data?.error || "Failed to load group");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    // Setup Socket.IO for real-time updates
    if (groupId && currentUser) {
      const socketUrl = process.env.REACT_APP_SOCKET_URL || process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3001';
      socketRef.current = io(socketUrl);

      const joinData = {
        groupId,
        userId: currentUser.uid || currentUser.id,
        userName: currentUser.name || currentUser.email || "User",
      };

      socketRef.current.emit("join-group", joinData);

      // Listen for new join requests (owner only)
      socketRef.current.on("new-join-request", (data) => {
        if (String(data.groupId) === String(groupId)) {
          loadJoinRequests(group); // Refresh requests
        }
      });

      // Listen for request status updates
      socketRef.current.on("join-request-approved", (data) => {
        if (String(data.groupId) === String(groupId)) {
          load(); // Refresh group
          loadUserRequestStatus(); // Refresh user's request status
        }
      });

      socketRef.current.on("join-request-rejected", (data) => {
        if (String(data.groupId) === String(groupId)) {
          loadUserRequestStatus(); // Refresh user's request status
        }
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [groupId, currentUser]);

  const loadJoinRequests = async (groupData = null) => {
    const groupToCheck = groupData || group;
    if (!groupToCheck || !currentUser) return;

    const userId = currentUser.uid || currentUser.id;
    const isOwner =
      String(groupToCheck.creator?._id || groupToCheck.creator) ===
      String(userId);

    if (!isOwner) return; // Only owners can see requests

    setLoadingRequests(true);
    try {
      const { data } = await api.get(`/study-groups/${groupId}/join-requests`);
      setJoinRequests(data || []);
    } catch (e) {
      console.error("Error loading join requests:", e);
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadUserRequestStatus = async () => {
    if (!currentUser || !groupId) return;

    try {
      const { data } = await api.get("/study-groups/join-requests/my");
      // Compare as strings to handle ObjectId vs string mismatch
      const userRequest = data.find(
        (req) => String(req.groupId) === String(groupId)
      );
      setUserRequestStatus(userRequest?.status || null);
    } catch (e) {
      console.error("Error loading user request status:", e);
    }
  };

  const handleRequestToJoin = async () => {
    if (!currentUser) {
      alert("You must be logged in to request to join");
      return;
    }

    try {
      console.log("Sending join request for group:", groupId);
      const response = await api.post(`/study-groups/${groupId}/request-join`);
      console.log("Join request response:", response.data);
      setUserRequestStatus("pending");
      alert("Join request sent! The group owner will review your request.");
    } catch (e) {
      console.error("Error sending join request:", e);
      console.error("Error response:", e?.response?.data);
      console.error("Error status:", e?.response?.status);
      const errorMsg =
        e?.response?.data?.error || e?.message || "Failed to send join request";
      alert(`Error: ${errorMsg}\n\nCheck browser console for details.`);
      if (errorMsg.includes("already")) {
        loadUserRequestStatus(); // Refresh status
      }
    }
  };

  const handleApproveRequest = async (requestId) => {
    try {
      await api.post(
        `/study-groups/${groupId}/join-requests/${requestId}/approve`
      );
      load(); // Refresh group (which will also refresh requests)
    } catch (e) {
      alert(e?.response?.data?.error || "Failed to approve request");
    }
  };

  const handleRejectRequest = async (requestId) => {
    const reason = window.prompt("Optional rejection reason:") || "";
    try {
      await api.post(
        `/study-groups/${groupId}/join-requests/${requestId}/reject`,
        { reason }
      );
      loadJoinRequests(group); // Refresh requests
    } catch (e) {
      alert(e?.response?.data?.error || "Failed to reject request");
    }
  };
  const handleLeaveGroup = async () => {
    if (!currentUser) {
      alert("You must be logged in to leave a group");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to leave this group? You will lose access to its sessions and discussion."
    );
    if (!confirmed) return;

    try {
      await api.post(`/study-groups/${groupId}/leave`);
      window.location.href = "/dashboard";
    } catch (e) {
      console.error("Error leaving group:", e);
      alert(e?.response?.data?.error || "Failed to leave group");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/study-groups/${groupId}`, {
        name: form.name,
        courseName: form.courseName,
        description: form.description,
        maxParticipants: Number(form.maxParticipants),
        // ❌ studyTimePeriod removed – we no longer edit it
      });
      setGroup(data);
      setEditing(false);
    } catch (e) {
      alert(e?.response?.data?.error || "Failed to update group");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dash-hero">
          <p>Loading…</p>
        </div>
      </div>
    );
  }
  if (err) {
    return (
      <div className="dashboard">
        <div className="dash-hero">
          <p style={{ color: "#fecaca" }}>{err}</p>
        </div>
        <div className="group-card" style={{ marginTop: 16, padding: 16 }}>
          <button className="primary-btn btn-sm" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>
    );
  }
  if (!group) return null;

  // --- helpers for robust display ---
  const ownerName =
    group?.creator && typeof group.creator === "object" && group.creator.name
      ? group.creator.name
      : group?.creatorName || "Unknown";

  const ownerEmail =
    group?.creator && typeof group.creator === "object" && group.creator.email
      ? group.creator.email
      : null;

  const members = Array.isArray(group?.members) ? group.members : [];
  const userId = currentUser?.uid || currentUser?.id;
  const isOwner =
    userId && String(group.creator?._id || group.creator) === String(userId);
  const isMember =
    userId && members.some((m) => String(m?._id || m) === String(userId));
  const isFull = members.length >= (group.maxParticipants || 999);

  const renderMember = (m, i) => {
    // m can be an object (populated) or a string (UID)
    if (m && typeof m === "object") {
      return (
        <li
          key={m._id || i}
          style={{
            padding: "8px 0",
            borderTop: "1px solid var(--border-color)",
          }}
        >
          <strong>{m.name || "(No name)"}</strong>
          {m.email ? <span className="muted"> — {m.email}</span> : null}
        </li>
      );
    }
    // string UID fallback
    return (
      <li
        key={m || i}
        style={{ padding: "8px 0", borderTop: "1px solid var(--border-color)" }}
      >
        <strong>Member</strong> <span className="muted">— {String(m)}</span>
      </li>
    );
  };

  return (
    <div className="dashboard">
      {/* Hero */}
      <div className="dash-hero">
        <div>
          <h2 style={{ marginBottom: 6 }}>{group.name}</h2>
          <p>All details for this study group.</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(isOwner || isMember) && (
            <button
              className="primary-btn btn-sm"
              onClick={() => navigate(`/discussion/${group._id}`)}
            >
              Go to Discussion
            </button>
          )}

          {/* OWNER ONLY: Edit + Add Session */}
          {isOwner &&
            (!editing ? (
              <>
                <button
                  className="primary-btn btn-sm"
                  onClick={() => setEditing(true)}
                >
                  Edit
                </button>
                <button
                  className="primary-btn btn-sm"
                  onClick={() => setShowAddSession(true)}
                >
                  Add Session
                </button>
              </>
            ) : (
              <>
                <button
                  className="primary-btn btn-sm"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save"}
                </button>
                <button
                  className="cancel-btn btn-sm"
                  onClick={() => {
                    setEditing(false);
                    load();
                  }}
                >
                  Cancel
                </button>
              </>
            ))}

          {/* MEMBER ONLY: Leave Group button */}
          {isMember && !isOwner && (
            <button className="cancel-btn btn-sm" onClick={handleLeaveGroup}>
              Leave Group
            </button>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="groups-grid">
        <div className="group-card" style={{ gridColumn: "1 / -1" }}>
          {!editing ? (
            <>
              <div className="muted" style={{ marginBottom: 8 }}>
                Course: <strong>{group.courseName || "—"}</strong>
                &nbsp;•&nbsp; Members:{" "}
                <strong>
                  {members.length || 0}/{group.maxParticipants ?? "-"}
                </strong>
                {/* ❌ Study time removed from display */}
              </div>

              <div className="muted" style={{ marginBottom: 12 }}>
                Owner: <strong>{ownerName}</strong>
                {ownerEmail ? <> ({ownerEmail})</> : null}
              </div>

              <div style={{ marginBottom: 16 }}>
                <h4 style={{ margin: "4px 0" }}>Description</h4>
                <div className="muted">
                  {group.description?.trim()
                    ? group.description
                    : "No description provided."}
                </div>
              </div>

              <div>
                <h4 style={{ margin: "4px 0" }}>Members</h4>
                {members.length === 0 ? (
                  <div className="muted">No members yet.</div>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {members.map((m, i) => renderMember(m, i))}
                  </ul>
                )}
              </div>

              {/* Request to Join Section (for non-members) */}
              {!isMember && !isOwner && (
                <div
                  style={{
                    marginTop: 24,
                    padding: 16,
                    backgroundColor: "var(--bg-secondary)",
                    borderRadius: 8,
                  }}
                >
                  <h4 style={{ margin: "4px 0 12px 0" }}>Join This Group</h4>
                  {isFull ? (
                    <div className="muted" style={{ marginBottom: 12 }}>
                      This group is full. No more members can be added.
                    </div>
                  ) : userRequestStatus === "pending" ? (
                    <div style={{ color: "#fbbf24" }}>
                      <strong>⏳ Your join request is pending approval</strong>
                    </div>
                  ) : userRequestStatus === "approved" && isMember ? (
                    <div style={{ color: "#10b981" }}>
                      <strong>
                        ✅ Your request was approved! You are now a member.
                      </strong>
                    </div>
                  ) : userRequestStatus === "rejected" ? (
                    <div style={{ color: "#ef4444" }}>
                      <button
                        className="primary-btn btn-sm"
                        style={{ marginTop: 8 }}
                        onClick={handleRequestToJoin}
                      >
                        Request Again
                      </button>
                    </div>
                  ) : (
                    <button
                      className="primary-btn btn-sm"
                      onClick={handleRequestToJoin}
                    >
                      Request to Join
                    </button>
                  )}
                </div>
              )}

              {/* Pending Requests Section (for owners) */}
              {isOwner && (
                <div style={{ marginTop: 24 }}>
                  <h4 style={{ margin: "4px 0 12px 0" }}>
                    Pending Join Requests
                  </h4>
                  {loadingRequests ? (
                    <div className="muted">Loading requests...</div>
                  ) : joinRequests.filter((req) => req.status === "pending")
                      .length === 0 ? (
                    <div className="muted">No pending requests.</div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      {joinRequests
                        .filter((req) => req.status === "pending")
                        .map((request) => (
                          <div
                            key={request._id}
                            style={{
                              padding: 12,
                              backgroundColor: "var(--bg-secondary)",
                              borderRadius: 8,
                              border: "1px solid var(--border-color)",
                            }}
                          >
                            <div style={{ marginBottom: 8 }}>
                              <strong>
                                {request.user?.name || "Unknown User"}
                              </strong>
                              {request.user?.email && (
                                <span className="muted">
                                  {" "}
                                  — {request.user.email}
                                </span>
                              )}
                            </div>
                            <div
                              className="muted"
                              style={{ fontSize: "0.9em", marginBottom: 8 }}
                            >
                              Requested:{" "}
                              {new Date(request.requestedAt).toLocaleString()}
                            </div>
                            <div style={{ display: "flex", gap: 8 }}>
                              <button
                                className="primary-btn btn-sm"
                                onClick={() =>
                                  handleApproveRequest(request._id)
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="cancel-btn btn-sm"
                                onClick={() => handleRejectRequest(request._id)}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {showAddSession && (
                <div style={{ marginTop: 24 }}>
                  <h4 style={{ margin: "4px 0" }}>Add Session</h4>
                  <AddSessionForm
                    groupId={group._id}
                    onCreated={() => {
                      setShowAddSession(false);
                      load(); // refresh group details (including sessions if you show them later)
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              {/* Edit form */}
              <div className="muted" style={{ marginBottom: 12 }}>
                Editing group settings
              </div>

              <label className="muted">Group Name</label>
              <input
                className="input-field"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="Group name"
              />

              <label className="muted">Course Name</label>
              <input
                className="input-field"
                value={form.courseName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, courseName: e.target.value }))
                }
                placeholder="Course name"
              />

              <label className="muted">Description</label>
              <textarea
                className="input-field"
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="What is this group about?"
              />

              <label className="muted">Max Participants</label>
              <input
                type="number"
                min="1"
                className="input-field"
                value={form.maxParticipants}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maxParticipants: e.target.value }))
                }
                placeholder="Max participants"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupDetails;

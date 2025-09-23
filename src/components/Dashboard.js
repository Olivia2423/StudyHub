import React, { useEffect, useState } from 'react';
import '../App.css';

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [groupNameToJoin, setGroupNameToJoin] = useState('');
  const [joinMessage, setJoinMessage] = useState('');
  const [joinMessageType, setJoinMessageType] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Create form fields
  const [courseName, setCourseName] = useState('');
  const [description, setDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [studyTimePeriod, setStudyTimePeriod] = useState('Flexible');

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    courseName: '',
    description: '',
    maxParticipants: 10,
    studyTimePeriod: 'Flexible',
  });

  useEffect(() => {
    const fetchUserGroups = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        return;
      }
      
      try {
        const response = await fetch('http://localhost:3001/api/study-groups/', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch groups: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Fetched groups:', data);
        
        // Handle different response formats
        setGroups(Array.isArray(data) ? data : data.groups || []);
      } catch (error) {
        console.error('Error fetching groups:', error);
      }
    };

    fetchUserGroups();
  }, []);

  const resetCreateForm = () => {
    setNewGroupName('');
    setCourseName('');
    setDescription('');
    setMaxParticipants(10);
    setStudyTimePeriod('Flexible');
  };

  const handleCreateGroup = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('You must be logged in to create a group');
      return;
    }

    if (!newGroupName.trim() || !courseName.trim()) {
      alert('Please enter both Group Name and Course Name.');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/api/study-groups/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newGroupName,
          courseName,
          description,
          maxParticipants: Number(maxParticipants),
          studyTimePeriod,
        }),
      });

      const txt = await res.text();
      let created = {};
      try { created = txt ? JSON.parse(txt) : {}; } catch {}

      if (!res.ok) {
        alert((created && created.error) || `Create failed (${res.status})`);
        return;
      }

      setGroups(prev => [created, ...prev]);
      resetCreateForm();
      setShowForm(false);

      // best-effort refresh
      try {
        const refresh = await fetch('http://localhost:3001/api/study-groups/', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (refresh.ok) {
          const dataTxt = await refresh.text();
          const data = dataTxt ? JSON.parse(dataTxt) : [];
          setGroups(Array.isArray(data) ? data : data.groups || []);
        }
      } catch {}
    } catch (e) {
      console.error('Create request failed:', e);
      alert('Network error while creating group');
    }
  };

  // Delete (creator-only enforced on server)
  const handleDeleteGroup = async (id) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('You must be logged in to delete a group');
      return;
    }
    if (!window.confirm('Delete this group? This cannot be undone.')) return;

    try {
      const res = await fetch(`http://localhost:3001/api/study-groups/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const txt = await res.text();
      let data = {};
      try { data = txt ? JSON.parse(txt) : {}; } catch {}

      if (!res.ok) {
        alert(data.error || `Delete failed (${res.status})`);
        return;
      }

      setGroups(prev => prev.filter(g => (g._id || g.id) !== id));
      if (editingId === id) {
        setEditingId(null);
      }
    } catch (e) {
      console.error('Delete request failed:', e);
      alert('Network error while deleting group');
    }
  };

  // ----- INLINE EDIT -----
  const startEdit = (group) => {
    const gid = group._id || group.id;
    setEditingId(gid);
    setEditForm({
      name: group.name || '',
      courseName: group.courseName || '',
      description: group.description || '',
      maxParticipants: group.maxParticipants ?? 10,
      studyTimePeriod: group.studyTimePeriod || 'Flexible',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleEditChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const saveEdit = async (id) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('You must be logged in to edit a group');
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/api/study-groups/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editForm.name,
          courseName: editForm.courseName,
          description: editForm.description,
          maxParticipants: Number(editForm.maxParticipants),
          studyTimePeriod: editForm.studyTimePeriod,
        }),
      });

      const txt = await res.text();
      let updated = {};
      try { updated = txt ? JSON.parse(txt) : {}; } catch {}

      if (!res.ok) {
        alert((updated && updated.error) || `Update failed (${res.status})`);
        return;
      }

      setGroups(prev =>
        prev.map(g => ((g._id || g.id) === id ? updated : g))
      );
      setEditingId(null);
    } catch (e) {
      console.error('Update request failed:', e);
      alert('Network error while updating group');
    }
  };

  // Actually join a group by name
  const handleSendJoinRequest = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    if (!token) {
      setJoinMessage('You must be logged in to join a group.');
      setJoinMessageType('error');
      return;
    }

    if (!groupNameToJoin.trim()) {
      setJoinMessage('Please enter a group name.');
      setJoinMessageType('error');
      return;
    }

    setIsLoading(true);

    try {
      // First, find all groups to search for the one with matching name
      const allGroupsResponse = await fetch('http://localhost:3001/api/study-groups/', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!allGroupsResponse.ok) {
        throw new Error('Failed to fetch groups');
      }

      const allGroups = await allGroupsResponse.json();
      const targetGroup = allGroups.find(group => 
        group.name && group.name.toLowerCase() === groupNameToJoin.trim().toLowerCase()
      );

      if (!targetGroup) {
        setJoinMessage(`Group "${groupNameToJoin}" not found.`);
        setJoinMessageType('error');
        setIsLoading(false);
        return;
      }

      // Check if already a member
      const currentUserId = JSON.parse(atob(token.split('.')[1])).id;
      const isAlreadyMember = targetGroup.members.some(member => 
        (member._id || member) === currentUserId
      );

      if (isAlreadyMember) {
        setJoinMessage(`You are already a member of "${groupNameToJoin}".`);
        setJoinMessageType('error');
        setIsLoading(false);
        return;
      }

      // Join the group
      const joinResponse = await fetch(`http://localhost:3001/api/study-groups/${targetGroup._id}/join`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!joinResponse.ok) {
        const errorData = await joinResponse.json();
        throw new Error(errorData.error || 'Failed to join group');
      }

      // Success! Refresh the groups list
      const refreshResponse = await fetch('http://localhost:3001/api/study-groups/', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        setGroups(Array.isArray(refreshData) ? refreshData : refreshData.groups || []);
      }

      setJoinMessage(`Successfully joined "${groupNameToJoin}"! You can now access the group discussion.`);
      setJoinMessageType('success');
      setGroupNameToJoin('');
    } catch (error) {
      console.error('Error joining group:', error);
      setJoinMessage(`Failed to join group: ${error.message}`);
      setJoinMessageType('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p>
        Welcome to your study hub! Here you can create new study groups or join existing ones.
      </p>

      <div className="dashboard-content" style={{ display: 'flex', gap: '2rem' }}>
        {/* LEFT: groups list as collapsibles */}
        <div className="group-list" style={{ flex: 1 }}>
          <h2>Your Study Groups</h2>
          <ul>
            {Array.isArray(groups) && groups.length > 0 ? (
              groups.map((group) => {
                const gid = group._id || group.id;
                const isEditing = editingId === gid;

                return (
                  <li
                    key={gid}
                    className="group-item"
                    style={{
                      alignItems: "stretch",
                      borderBottom: "1px solid #ecf0f1",
                    }}
                  >
                    <details className="group-accordion">
                      <summary className="group-summary">
                        <div className="left">
                          <span className="group-name">{group.name}</span>
                          {group.courseName && (
                            <span className="course"> — {group.courseName}</span>
                          )}
                        </div>
                        <div className="right" title="Expand">
                          <span className="chev" aria-hidden="true">▼</span>
                        </div>
                      </summary>

                      <div className="group-body" style={{ padding: "8px 0 12px" }}>
                        {!isEditing ? (
                          <>
                            <div><strong>Course:</strong> {group.courseName || "-"}</div>
                            <div><strong>Description:</strong> {group.description || "-"}</div>
                            <div><strong>Max participants:</strong> {group.maxParticipants ?? "-"}</div>
                            <div><strong>Study time:</strong> {group.studyTimePeriod || "-"}</div>
                            
                            {/* Discussion Board Link */}
                            <div style={{ marginTop: '10px' }}>
                              <a
                                href={`/discussion/${gid}`}
                                style={{ color: '#007bff', textDecoration: 'none' }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  window.location.href = `/discussion/${gid}`;
                                }}
                              >
                                💬 Join Discussion
                              </a>
                            </div>

                            <div className="form-actions" style={{ marginTop: "10px" }}>
                              <button
                                className="primary-btn btn-sm"
                                onClick={() => startEdit(group)}
                              >
                                Edit
                              </button>
                              <button
                                className="cancel-btn btn-sm"
                                onClick={() => handleDeleteGroup(gid)}
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <input
                              type="text"
                              className="input-field"
                              value={editForm.name}
                              onChange={(e) => handleEditChange("name", e.target.value)}
                              placeholder="Group Name"
                            />
                            <input
                              type="text"
                              className="input-field"
                              value={editForm.courseName}
                              onChange={(e) => handleEditChange("courseName", e.target.value)}
                              placeholder="Course Name"
                            />
                            <textarea
                              className="input-field"
                              rows={3}
                              value={editForm.description}
                              onChange={(e) => handleEditChange("description", e.target.value)}
                              placeholder="Description"
                            />
                            <input
                              type="number"
                              min="1"
                              className="input-field"
                              value={editForm.maxParticipants}
                              onChange={(e) => handleEditChange("maxParticipants", e.target.value)}
                              placeholder="Max Participants"
                            />
                            <select
                              className="input-field"
                              value={editForm.studyTimePeriod}
                              onChange={(e) => handleEditChange("studyTimePeriod", e.target.value)}
                            >
                              <option>Flexible</option>
                              <option>Morning</option>
                              <option>Afternoon</option>
                              <option>Evening</option>
                            </select>

                            <div className="form-actions">
                              <button
                                className="primary-btn btn-sm"
                                onClick={() => saveEdit(gid)}
                              >
                                Save
                              </button>
                              <button
                                className="cancel-btn btn-sm"
                                onClick={cancelEdit}
                              >
                                Cancel
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })
            ) : (
              <li>No groups available</li>
            )}
          </ul>
        </div>

        {/* RIGHT: create + join column */}
        <div className="create-group" style={{ flex: 1 }}>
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

          <hr style={{ margin: '1rem 0' }} />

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
                  {isLoading ? 'Joining...' : 'Send Request'}
                </button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowJoinForm(false);
                    setGroupNameToJoin('');
                    setJoinMessage('');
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
              className={`message ${joinMessageType === 'success' ? 'success' : 'error'}`}
              style={{
                marginTop: '1rem',
                padding: '0.5rem',
                borderRadius: '4px',
                backgroundColor: joinMessageType === 'success' ? '#d4edda' : '#f8d7da',
                color: joinMessageType === 'success' ? '#155724' : '#721c24',
                border: `1px solid ${joinMessageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
              }}
            >
              {joinMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
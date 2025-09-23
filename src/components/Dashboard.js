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

  // NEW: extra fields for the create form
  const [courseName, setCourseName] = useState('');
  const [description, setDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [studyTimePeriod, setStudyTimePeriod] = useState('Flexible');

  useEffect(() => {
    const fetchUserGroups = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        return;
      }

      try {
        const response = await fetch('http://localhost:3001/api/study-groups/', {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch groups: ${response.status}`);
        }

        const data = await response.json();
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
    // 1) Create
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
    try { created = txt ? JSON.parse(txt) : {}; } catch (_) {}

    if (!res.ok) {
      alert((created && created.error) || `Create failed (${res.status})`);
      return;
    }

    // 2) Optimistically update list with the created doc
    setGroups(prev => [created, ...prev]);

    // 3) Reset + close form
    setNewGroupName('');
    setCourseName('');
    setDescription('');
    setMaxParticipants(10);
    setStudyTimePeriod('Flexible');
    setShowForm(false);

    // 4)  Refresh list, but don't treat refresh failure as "create failed"
    try {
      const refresh = await fetch('http://localhost:3001/api/study-groups/', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (refresh.ok) {
        const dataTxt = await refresh.text();
        const data = dataTxt ? JSON.parse(dataTxt) : [];
        setGroups(Array.isArray(data) ? data : data.groups || []);
      }
    } catch {
      // ignore refresh errors; creation already succeeded
    }
  } catch (e) {
    console.error('Create request failed:', e);
    alert('Network error while creating group');
  }
};


  // Join
  const handleSendJoinRequest = (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    if (!token) {
      setJoinMessage('You must be logged in to join a group.');
      setJoinMessageType('error');
      return;
    }

    if (!groupNameToJoin.trim()) {
      setJoinMessage('Please enter a valid group name.');
      setJoinMessageType('error');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const groupExists = groups.some(
        (group) => group.name && group.name.toLowerCase() === groupNameToJoin.trim().toLowerCase()
      );

      if (groupExists) {
        setJoinMessage(`Successfully joined the "${groupNameToJoin}" group!`);
        setJoinMessageType('success');
        setGroupNameToJoin('');
      } else {
        setJoinMessage(`Failed to join group. Group "${groupNameToJoin}" not found.`);
        setJoinMessageType('error');
      }

      setIsLoading(false);
    }, 800);
  };

  return (
    <div className="dashboard">
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p className="description">
        Here you can create or join study groups, schedule sessions, and collaborate with peers.
      </p>

      <div className="dashboard-content" style={{ display: 'flex', gap: '2rem' }}>
        {/* LEFT: groups list (unchanged) */}
        <div className="group-list" style={{ flex: 1 }}>
          <h2>Your Study Groups</h2>
          <ul>
            {Array.isArray(groups) && groups.length > 0 ? (
              groups.map((group) => (
                <li key={group._id || group.id}>
                  <span className="group-name">{group.name}</span>
                  {/* Show the new fields if present */}
                  {group.courseName && <span> — {group.courseName}</span>}
                </li>
              ))
            ) : (
              <li>No groups available</li>
            )}
          </ul>
        </div>

        {/* RIGHT: create + join column (layout preserved) */}
        <div className="create-group" style={{ flex: 1 }}>
          <h2>Create a New Group</h2>

          {!showForm ? (
            <button className="primary-btn" onClick={() => setShowForm(true)}>
              Create New Group
            </button>
          ) : (
            <>
              {/* Original single input still first */}
              <input
                type="text"
                className="input-field"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Group Name"
              />

              {/* fields (appear only when the form is open) */}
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
                <button className="primary-btn" onClick={handleCreateGroup}>Create Group</button>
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

          {/* JOIN section */}
          <h2>Join an Existing Group</h2>
          {!showJoinForm ? (
            <button
              className="primary-btn"
              onClick={() => {
                setShowJoinForm(true);
                setJoinMessage('');
              }}
            >
              Send Request to Join Group
            </button>
          ) : (
            <form onSubmit={handleSendJoinRequest}>
              <input
                type="text"
                className="input-field"
                value={groupNameToJoin}
                onChange={(e) => setGroupNameToJoin(e.target.value)}
                placeholder="Enter group name"
              />
              <div className="form-actions">
                <button type="submit" className="primary-btn" disabled={isLoading}>
                  {isLoading ? 'Sending...' : 'Send Request'}
                </button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowJoinForm(false);
                    setJoinMessage('');
                  }}
                >
                  Cancel
                </button>
              </div>

              {joinMessage && (
                <p
                  style={{
                    color: joinMessageType === 'success' ? 'green' : 'red',
                    marginTop: '10px',
                    padding: '8px',
                    backgroundColor: joinMessageType === 'success' ? '#d4edda' : '#f8d7da',
                    borderRadius: '4px',
                  }}
                >
                  {joinMessage}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

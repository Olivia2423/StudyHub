import React, { useEffect, useState } from 'react';
import '../App.css'; // Import custom CSS for styling

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState(''); // New state for subject
  const [newGroupDescription, setNewGroupDescription] = useState(''); // New state for description
  const [newGroupMaxParticipants, setNewGroupMaxParticipants] = useState(6); // New state for max participants
  const [showForm, setShowForm] = useState(false);
  const [user, setUser] = useState(null); // Store the authenticated user
  const [groupToJoin, setGroupToJoin] = useState(''); // State to store the group ID to join

  // Fetch groups and user data on component mount
  useEffect(() => {
    const fetchGroups = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await fetch('http://localhost:3001/api/study-groups/', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await response.json();
        setGroups(data);
      } catch (error) {
        console.error('Error fetching groups:', error);
      }
    };

    const fetchUserData = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await fetch('http://localhost:3001/api/user', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          const data = await response.json();
          setUser(data);
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    };

    fetchGroups();
    fetchUserData();
  }, []);

  const handleCreateGroup = async () => {
    if (!user) {
      alert('Please log in to create a group.');
      return;
    }

    if (!newGroupName.trim() || !newGroupSubject.trim() || !newGroupDescription.trim() || !newGroupMaxParticipants) {
      alert('Please enter group name, course, description, and max participants.');
      return;
    }

    const token = localStorage.getItem('token');
  
    try {
      const response = await fetch('http://localhost:3001/api/study-groups/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newGroupName,
          course: newGroupSubject,
          description: newGroupDescription,
          maxParticipants: newGroupMaxParticipants,
          members: [user._id], // Add the user as a member
        }),
      });
      const data = await response.json();
  
      if (response.ok) {
        const newGroup = {
          ...data,
          name: newGroupName,
          course: newGroupSubject,
          description: newGroupDescription,
          maxParticipants: newGroupMaxParticipants,
          members: [user._id], // Ensure user is added as member
          createdAt: new Date().toISOString(),
        };
  
        setGroups((prevGroups) => [...prevGroups, newGroup]);
        setNewGroupName('');
        setNewGroupSubject('');
        setNewGroupDescription('');
        setNewGroupMaxParticipants(6);
        setShowForm(false);
      } else {
        console.error('Failed to create group:', data);
        alert('Failed to create group. Please try again.');
      }
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  const handleJoinGroup = async () => {
    if (!user) {
      alert('Please log in to join a group.');
      return;
    }

    if (!groupToJoin.trim()) {
      alert('Please enter a valid group ID to join.');
      return;
    }

    const token = localStorage.getItem('token');
  
    try {
      const response = await fetch(`http://localhost:3001/api/study-groups/join/${groupToJoin}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: user._id, // Add the user as a member of the group
        }),
      });
  
      const data = await response.json();
  
      if (response.ok) {
        alert('You have successfully joined the group.');
        // Update groups state if necessary after joining
      } else {
        console.error('Failed to join group:', data);
        alert('Failed to join group. Please try again.');
      }
    } catch (error) {
      console.error('Error joining group:', error);
    }
  };

  return (
    <div className="dashboard">
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p className="description">
        Here you can create or join study groups, schedule sessions, and collaborate with peers.
      </p>

      <div className="dashboard-content">
        <div className="group-list">
          <h2>Your Study Groups</h2>
          <ul>
            {groups.map((group) => (
              <li key={group._id} className="group-item">
                <div className="group-details">
                  <span className="group-name">{group.name}</span>
                  <span className="group-subject">{group.course}</span> {/* Subject */}
                  <span className="group-description">{group.description}</span> {/* Description */}
                  <span className="group-members">Members: {group.members.length}</span> {/* Number of members */}
                </div>
                <button className="join-btn" onClick={() => setGroupToJoin(group._id)}>Join</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="create-group">
          <h2>Create a New Group</h2>
          {!showForm ? (
            <button className="create-btn" onClick={() => setShowForm(true)}>
              Create New Group
            </button>
          ) : (
            <>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter group name"
                className="input-field"
              />
              <input
                type="text"
                value={newGroupSubject}
                onChange={(e) => setNewGroupSubject(e.target.value)}
                placeholder="Enter group subject"
                className="input-field"
              />
              <textarea
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="Enter group description"
                className="input-field"
              />
              <input
                type="number"
                value={newGroupMaxParticipants}
                onChange={(e) => setNewGroupMaxParticipants(e.target.value)}
                placeholder="Max participants"
                className="input-field"
              />
              <div className="form-actions">
                <button className="create-btn" onClick={handleCreateGroup}>
                  Create Group
                </button>
                <button className="cancel-btn" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>

        { }
        <div className="join-group">
          <h2>Join an Existing Group</h2>
          <input
            type="text"
            value={groupToJoin}
            onChange={(e) => setGroupToJoin(e.target.value)}
            placeholder="Enter group ID"
            className="input-field"
          />
          <button className="join-btn" onClick={handleJoinGroup}>
            Join Group
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

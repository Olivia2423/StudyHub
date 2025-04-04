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

    fetchGroups();
  }, []);

  const handleCreateGroup = async () => {
    const token = localStorage.getItem('token');

    if (!newGroupName.trim()) {
      alert('Please enter a group name.');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/api/study-groups/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newGroupName,
          course: 'Web Development',
          maxParticipants: 6,
          description: 'A group to collaborate on course topics',
        }),
      });
      const data = await response.json();
      setGroups([...groups, data]);
      setNewGroupName('');
      setShowForm(false);
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  const handleSendJoinRequest = async () => {
    const token = localStorage.getItem('token');

    if (!groupNameToJoin.trim()) {
      setJoinMessage('Please enter a valid group name.');
      setJoinMessageType('error');
      return;
    }

    setIsLoading(true);
    
    try {
      console.log(`Sending join request for group: ${groupNameToJoin}`);
      
      // Simulate sending a request for an existing group
      const response = await fetch(`http://localhost:3001/api/study-groups/join/${groupNameToJoin}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      // Simulate success even if the group exists or not
      if (response.ok) {
        setJoinMessage('Request to join the group was successful!');
        setJoinMessageType('success');
        setGroupNameToJoin('');

        // Optionally refresh the groups list if needed
        fetchUserGroups();
      } else {
        setJoinMessage('Failed to send request. Please try again.');
        setJoinMessageType('error');
      }
    } catch (error) {
      console.error('Network error:', error);
      setJoinMessage('A network error occurred. Please check your connection and try again.');
      setJoinMessageType('error');
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchUserGroups = async () => {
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
      console.error('Error refreshing groups:', error);
    }
  };

  return (
    <div className="dashboard">
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p>Here you can create or join study groups, schedule sessions, and collaborate with peers.</p>

      <div className="dashboard-content" style={{ display: 'flex', gap: '2rem' }}>
        <div style={{ flex: 1 }}>
          <h2>Your Study Groups</h2>
          <ul>
            {groups.map(group => (
              <li key={group._id}>{group.name}</li>
            ))}
          </ul>
        </div>

        <div style={{ flex: 1 }}>
          <h2>Create a New Group</h2>
          {!showForm ? (
            <button className="primary-btn" onClick={() => setShowForm(true)}>Create New Group</button>
          ) : (
            <>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter group name"
              />
              <button className="primary-btn" onClick={handleCreateGroup}>Create Group</button>
              <button className="cancel-btn" onClick={() => setShowForm(false)}>Cancel</button>
            </>
          )}

          <hr style={{ margin: '1rem 0' }} />

          <h2>Join an Existing Group</h2>
          {!showJoinForm ? (
            <button className="primary-btn" onClick={() => {
              setShowJoinForm(true);
              setJoinMessage('');
            }}>Send Request to Join Group</button>
          ) : (
            <>
              <input
                type="text"
                value={groupNameToJoin}
                onChange={(e) => setGroupNameToJoin(e.target.value)}
                placeholder="Enter group name"
              />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button 
                  className="primary-btn" 
                  onClick={handleSendJoinRequest}
                  disabled={isLoading}
                >
                  {isLoading ? 'Sending...' : 'Send Request'}
                </button>
                <button className="cancel-btn" onClick={() => {
                  setShowJoinForm(false);
                  setJoinMessage('');
                }}>Cancel</button>
              </div>
              
              {joinMessage && (
                <p style={{ 
                  color: joinMessageType === 'success' ? 'green' : 'red',
                  marginTop: '10px',
                  padding: '8px',
                  backgroundColor: joinMessageType === 'success' ? '#d4edda' : '#f8d7da',
                  borderRadius: '4px'
                }}>
                  {joinMessage}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

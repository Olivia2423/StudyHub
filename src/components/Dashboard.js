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

  // Keep the original fetchUserGroups functionality intact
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

  const handleCreateGroup = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('You must be logged in to create a group');
      return;
    }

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
      
      if (!response.ok) {
        throw new Error(`Failed to create group: ${response.status}`);
      }
      
      // Use the response but ignore it to avoid the unused variable warning
      await response.json();
      
      // Refresh the groups list - simplified to avoid another unused variable
      const refreshResponse = await fetch('http://localhost:3001/api/study-groups/', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        setGroups(Array.isArray(refreshData) ? refreshData : refreshData.groups || []);
      }
      
      setNewGroupName('');
      setShowForm(false);
    } catch (error) {
      console.error('Error creating group:', error);
      alert('Failed to create group. Please try again.');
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
      setJoinMessage('Please enter a valid group name.');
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
        setJoinMessage(`Group "${groupNameToJoin}" not found. Make sure the name is correct.`);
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
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p>Here you can create or join study groups, schedule sessions, and collaborate with peers.</p>

      <div className="dashboard-content" style={{ display: 'flex', gap: '2rem' }}>
        <div style={{ flex: 1 }}>
          <h2>Your Study Groups</h2>
          <ul>
            {Array.isArray(groups) && groups.length > 0 ? (
              groups.map(group => (
                <li key={group._id || group.id} style={{ marginBottom: '10px', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
                  <div style={{ fontWeight: 'bold' }}>{group.name}</div>
                  <div style={{ marginTop: '5px' }}>
                    <a 
                      href={`/discussion/${group._id || group.id}`} 
                      style={{ color: '#007bff', textDecoration: 'none' }}
                      onClick={(e) => {
                        e.preventDefault();
                        window.location.href = `/discussion/${group._id || group.id}`;
                      }}
                    >
                      💬 Join Discussion
                    </a>
                  </div>
                </li>
              ))
            ) : (
              <li>No groups available</li>
            )}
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
                value={groupNameToJoin}
                onChange={(e) => setGroupNameToJoin(e.target.value)}
                placeholder="Enter group name"
              />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={isLoading}
                >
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
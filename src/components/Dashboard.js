import React, { useEffect, useState } from 'react';

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [showForm, setShowForm] = useState(false);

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
      console.log('Creating group:', newGroupName);
      setGroups([...groups, data]);
      setNewGroupName('');
      setShowForm(false);
    } catch (error) {
      console.error('Error creating group:', error);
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
            <button onClick={() => setShowForm(true)}>Create New Group</button>
          ) : (
            <>
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter group name"
              />
              <button onClick={handleCreateGroup}>Create Group</button>
              <button onClick={() => setShowForm(false)}>Cancel</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

import React, { useState } from 'react';
import { Card, Button, Row, Col, ListGroup, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';

function Dashboard() {
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [studyGroups, setStudyGroups] = useState([
    { name: 'Math 101 Study Group', members: 5 },
    { name: 'History 201 Study Group', members: 8 },
  ]);
  const [upcomingSessions] = useState([
    { course: 'Math 101', date: '2025-02-16', time: '10:00 AM', location: 'Online' },
    { course: 'History 201', date: '2025-02-17', time: '2:00 PM', location: 'Room 101' },
  ]);

  const handleCreateGroup = () => {
    if (newGroupName) {
      setStudyGroups([...studyGroups, { name: newGroupName, members: 0 }]);
      setNewGroupName('');
      setIsCreatingGroup(false);
    }
  };

  return (
    <div className="container mt-5">
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p>Here you can create or join study groups, schedule sessions, and collaborate with peers.</p>

      {/* Create or Join Study Groups */}
      <Card className="mt-4">
        <Card.Header as="h5">Study Groups</Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <h5>Your Study Groups</h5>
              <ListGroup>
                {studyGroups.map((group, index) => (
                  <ListGroup.Item key={index}>
                    <div>
                      <strong>{group.name}</strong>
                      <div>{group.members} members</div>
                    </div>
                    <Button variant="outline-primary" size="sm" className="mt-2">
                      Join Group
                    </Button>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Col>
            <Col md={6}>
              <h5>Create a New Group</h5>
              {!isCreatingGroup ? (
                <Button onClick={() => setIsCreatingGroup(true)} variant="primary">
                  Create New Group
                </Button>
              ) : (
                <div>
                  <Form.Control
                    type="text"
                    placeholder="Enter group name"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                  />
                  <Button onClick={handleCreateGroup} variant="success" className="mt-2">
                    Create Group
                  </Button>
                  <Button onClick={() => setIsCreatingGroup(false)} variant="secondary" className="mt-2">
                    Cancel
                  </Button>
                </div>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Schedule a Study Session */}
      <Card className="mt-4">
        <Card.Header as="h5">Upcoming Study Sessions</Card.Header>
        <Card.Body>
          <ListGroup>
            {upcomingSessions.map((session, index) => (
              <ListGroup.Item key={index}>
                <div>
                  <strong>{session.course}</strong> - {session.date} at {session.time}
                </div>
                <div>Location: {session.location}</div>
                <Button variant="outline-info" size="sm" className="mt-2">
                  RSVP
                </Button>
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Card.Body>
      </Card>

      {/* Progress Tracking */}
      <Card className="mt-4">
        <Card.Header as="h5">Progress Tracking</Card.Header>
        <Card.Body>
          <p>Track your progress and improve your academic outcomes!</p>
          <div className="text-center">
            <Link to="/progress">
              <Button variant="primary">View Progress</Button>
            </Link>
          </div>
        </Card.Body>
      </Card>

      {/* Resources Section */}
      <Card className="mt-4">
        <Card.Header as="h5">Study Resources</Card.Header>
        <Card.Body>
          <p>Share notes, resources, and learning materials to help with your studies!</p>
          <Button variant="outline-success">Upload Resources</Button>
        </Card.Body>
      </Card>
    </div>
  );
}

export default Dashboard;

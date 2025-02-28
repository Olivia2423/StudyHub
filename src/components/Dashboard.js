import React, { useState } from 'react';
import { Button, Card, Row, Col, ListGroup, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom'
import '../App.css'; // Import custom CSS for styling

function Dashboard() {
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const studyGroups = []; // Replace with actual study group data

  const handleCreateGroup = () => {
    // Logic to create a new group
    console.log('Creating group:', newGroupName);
    setNewGroupName('');
    setIsCreatingGroup(false);
  };

  return (
    <div className="dashboard-container">
      <h1>Welcome to Your StudyHub Dashboard!</h1>
      <p>Here you can create or join study groups, schedule sessions, and collaborate with peers.</p>

      <Row className="mt-4">
        <Col md={6}>
          <Card className="study-group-card">
            <Card.Header as="h5">Your Study Groups</Card.Header>
            <Card.Body>
              <ListGroup>
                {studyGroups.map((group, index) => (
                  <ListGroup.Item key={index} className="group-item">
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
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="create-group-card">
            <Card.Header as="h5">Create a New Group</Card.Header>
            <Card.Body>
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
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default Dashboard;
import React from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import '../App.css'; // Import custom CSS for styling

function Home() {
  return (
    <div className="home-container">
      <div className="hero-section">
        <h1>Welcome to StudyHub</h1>
        <p>Join a study group, collaborate, and succeed academically!</p>
        <Link to="/dashboard">
          <Button variant="primary" size="lg">Get Started</Button>
        </Link>
        
      </div>
      <div className="features-section">
        <h2>Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Study Group Management</h3>
            <p>Create or join study groups tailored to your courses.</p>
          </div>
          <div className="feature-card">
            <h3>Scheduling Tools</h3>
            <p>Schedule study sessions and receive notifications.</p>
          </div>
          <div className="feature-card">
            <h3>Real-Time Collaboration</h3>
            <p>Engage with peers through discussion boards and resource sharing.</p>
          </div>
          <div className="feature-card">
            <h3>Progress Tracking</h3>
            <p>Monitor your study habits and improve your academic outcomes.</p>
            <Link to="/progress">
              <Button variant="outline-primary" size="sm">View Progress</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;

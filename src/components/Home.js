import React from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import '../App.css'; // Import custom CSS for styling

function Home() {
  return (
    <div className="home-container">
      <div className="hero-section">
        <h1>Collaborate. Learn. Succeed.</h1>
        <p>Discover study groups, schedule sessions, and track progress — together.</p>
        <Link to="/dashboard">
          <Button className="primary-btn" size="lg">Get Started</Button>
        </Link>
        
      </div>
      <div className="features-section">
        <h2>Everything you need to study smarter</h2>
        <p className="features-subtitle">Purpose-built tools to help teams learn efficiently</p>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Study Group Management</h3>
            <p>Create, browse, and manage study groups tailored to your courses.
            Organize members and keep everyone aligned.</p>
          </div>
          <div className="feature-card">
            <h3>Scheduling Tools</h3>
            <p>Schedule sessions, avoid conflicts, and stay on task with reminders.</p>
          </div>
          <div className="feature-card">
            <h3>Real-Time Collaboration</h3>
            <p>Engage with peers through discussion boards and resource sharing.
            Keep conversations focused and searchable.</p>
          </div>
          <div className="feature-card">
            <h3>Progress Tracking</h3>
            <p>Monitor your study habits, measure outcomes, and celebrate progress.</p>
            <Link to="/progress">
              <Button className="primary-btn btn-sm" size="sm">View Progress</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;

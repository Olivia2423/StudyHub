import React from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import '../App.css'; // Import custom CSS for styling

function About() {
  return (
    <div className="about-container">
      <div className="about-hero">
        <h1>About StudyHub</h1>
        <p>StudyHub is a platform that helps students collaborate and succeed in their academic journey.</p>
        <Link to="/dashboard">
          <Button variant="primary">Get Started</Button>
        </Link>
      </div>
      <div className="about-content">
        <h2>Our Mission</h2>
        <p>
          At StudyHub, our mission is to create a supportive and collaborative environment for students. 
          We believe that learning is more effective when done together, and our platform is designed to facilitate that.
        </p>
        <h2>Key Features</h2>
        <ul>
          <li>Join or create study groups tailored to your courses.</li>
          <li>Schedule study sessions and receive notifications.</li>
          <li>Engage with peers through discussion boards.</li>
          <li>Share resources and track your progress.</li>
        </ul>
      </div>
    </div>
  );
}

export default About;

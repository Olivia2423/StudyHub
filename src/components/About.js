import React from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import '../App.css'; // Import custom CSS for styling

function About() {
  return (
    <div className="about-container">
      <section className="hero-section" style={{ marginBottom: '28px' }}>
        <h1>About StudyHub</h1>
        <p>We help students collaborate, stay organized, and achieve more — together.</p>
        <Link to="/dashboard">
          <Button className="primary-btn">Get Started</Button>
        </Link>
      </section>

      <section className="features-section" style={{ paddingTop: 0 }}>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Our Mission</h3>
            <p>
              We believe learning is best when it’s shared. StudyHub empowers students to organize
              study groups, keep discussions focused, and make steady, visible progress.
            </p>
          </div>
          <div className="feature-card">
            <h3>How It Works</h3>
            <p>
              Create a group for your course, invite classmates, schedule sessions, and keep all your
              resources and conversations in one place.
            </p>
          </div>
          <div className="feature-card">
            <h3>Why StudyHub</h3>
            <p>
              Clear organization, collaborative tools, and progress tracking — designed to turn intent
              into outcomes.
            </p>
          </div>
        </div>
      </section>

      <section className="features-section" style={{ paddingTop: 0 }}>
        <h2>Values we stand by</h2>
        <p className="features-subtitle">Principles that guide how we build and learn</p>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Clarity</h3>
            <p>Keep information organized and accessible so teams can focus on learning.</p>
          </div>
          <div className="feature-card">
            <h3>Momentum</h3>
            <p>Small, consistent steps compound. Track progress and celebrate wins.</p>
          </div>
          <div className="feature-card">
            <h3>Community</h3>
            <p>Supportive peers make challenging courses manageable — and more fun.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;

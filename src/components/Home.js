import React from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="container mt-5">
      <h1>Welcome to StudyHub</h1>
      <p>Join a study group, collaborate, and succeed academically!</p>
      {/* Use Link to navigate to the Dashboard page */}
      <Link to="/dashboard">
        <Button variant="primary">Get Started</Button>
      </Link>
    </div>
  );
}

export default Home;

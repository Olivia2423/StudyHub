import React, { useState } from 'react';
import { Form, Button, Card, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../config/firebase';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setError('');
      setMessage('');
      setLoading(true);
      
      await sendPasswordResetEmail(auth, email);
      setMessage('Check your inbox for further instructions');
    } catch (err) {
      setError('Failed to reset password. Please check your email address.');
      console.error('Password reset error:', err);
    }
    
    setLoading(false);
  };

  return (
    <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
      <Card className="w-100" style={{ maxWidth: '420px', borderRadius: '16px', boxShadow: '0 6px 18px rgba(2,6,23,0.12)' }}>
        <Card.Body>
          <h2 className="text-center mb-2" style={{ color: '#4f46e5', fontWeight: 700 }}>Reset Password</h2>
          <p className="text-center mb-4" style={{ color: '#475569' }}>Enter your email to receive reset instructions</p>
          
          {error && <Alert variant="danger">{error}</Alert>}
          {message && <Alert variant="success">{message}</Alert>}
          
          <Form onSubmit={handleSubmit}>
            <Form.Group id="email">
              <Form.Label>Email</Form.Label>
              <Form.Control
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Form.Group>
            
            <Button disabled={loading} className="w-100 mt-4 primary-btn" type="submit" style={{ borderRadius: '10px' }}>
              {loading ? 'Sending...' : 'Send Reset Email'}
            </Button>
          </Form>
          
          <div className="w-100 text-center mt-3">
            Remember your password? <Link to="/login">Log In</Link>
          </div>
          <div className="w-100 text-center mt-2">
            Don't have an account? <Link to="/register">Sign Up</Link>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}

export default ForgotPassword;
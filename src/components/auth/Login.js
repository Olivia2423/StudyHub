import React, { useState } from 'react';
import { Form, Button, Card, Alert } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axios from '../../config/axios';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setCurrentUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      const response = await axios.post('/auth/login', { email, password });
      localStorage.setItem('token', response.data.token);
      setCurrentUser(response.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log in');
    }
    setLoading(false);
  };

  return (
    <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
      <Card className="w-100" style={{ maxWidth: '420px', borderRadius: '16px', boxShadow: '0 6px 18px rgba(2,6,23,0.12)' }}>
        <Card.Body>
          <h2 className="text-center mb-2" style={{ color: '#4f46e5', fontWeight: 700 }}>Welcome back</h2>
          <p className="text-center mb-4" style={{ color: '#475569' }}>Log in to continue your study journey</p>
          {error && <Alert variant="danger">{error}</Alert>}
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
            <Form.Group id="password" className="mt-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Form.Group>
            <Button disabled={loading} className="w-100 mt-4 primary-btn" type="submit" style={{ borderRadius: '10px' }}>
              Log In
            </Button>
          </Form>
          <div className="w-100 text-center mt-3">
            Don't have an account? <Link to="/register">Sign Up</Link>
          </div>
          <div className="w-100 text-center mt-3">
            Forgot your password? <Link to="/reset">Reset Password</Link>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}

export default Login;
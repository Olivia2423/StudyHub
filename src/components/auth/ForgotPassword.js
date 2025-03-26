import React, { useState } from 'react';
import { Form, Button, Card, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import axios from '../../config/axios';
const ForgotPassword = () => {

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const handleSubmit = async (e) => {
    
    try {
      setError('');
      const response = await axios.post('/auth/forgotpassword', { email });
      localStorage.setItem('token', response.data.token);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log in');
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
    <Card className="w-100" style={{ maxWidth: '400px' }}>
      <Card.Body>
        <h2 className="text-center mb-4">Forgot Password</h2>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="w-100 text-center mt-3">
          Please type in the email associated with your account.
        </div>
        <div className="w-100 text-center mt-3">
        </div>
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
          <Button className="w-100 mt-4" type="submit">
            Reset Password
          </Button>
        </Form>
      </Card.Body>
    </Card>
  </div>
  );
};

export default ForgotPassword;

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import axios from '../config/axios';
import io from 'socket.io-client';

const Discussion = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [groupInfo, setGroupInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Socket.IO connection effect
  useEffect(() => {
    if (groupId && currentUser) {
      // Initialize socket connection
      socketRef.current = io('http://localhost:3001');

      // Join the group room
      socketRef.current.emit('join-group', groupId);

      // Listen for new messages
      socketRef.current.on('new-message', (newMessage) => {
        setMessages(prev => {
          // Check if message already exists to avoid duplicates
          const messageExists = prev.some(msg => msg._id === newMessage._id);
          if (!messageExists) {
            return [...prev, newMessage];
          }
          return prev;
        });
      });

      // Cleanup on unmount
      return () => {
        if (socketRef.current) {
          socketRef.current.emit('leave-group', groupId);
          socketRef.current.disconnect();
        }
      };
    }
  }, [groupId, currentUser]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    if (currentUser) {
      fetchGroupInfo();
      fetchMessages();
    } else if (token && !currentUser) {
      // Give some time for AuthContext to set currentUser
      const timer = setTimeout(() => {
        if (localStorage.getItem('token') && !currentUser) {
          navigate('/login');
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [groupId, currentUser, navigate]);

  const fetchGroupInfo = async () => {
    try {
      const response = await axios.get(`/study-groups/${groupId}`);
      setGroupInfo(response.data);
    } catch (err) {
      console.error('Error fetching group info:', err);
      setError('Group not found or access denied');
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await axios.get(`/messages/${groupId}`);
      setMessages(response.data);
      setError('');
    } catch (err) {
      console.error('Error fetching messages:', err);
      if (err.response?.status === 403) {
        setError('Access denied. You are not a member of this group.');
      } else if (err.response?.status === 404) {
        setError('Study group not found.');
      } else {
        setError('Error loading messages. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePostMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setPosting(true);
    try {
      await axios.post(`/messages/${groupId}`, {
        content: newMessage.trim()
      });
      
      // Don't add message to state here - Socket.IO will handle it
      setNewMessage('');
      setError('');
    } catch (err) {
      console.error('Error posting message:', err);
      setError(err.response?.data?.error || 'Error posting message. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit', 
        minute: '2-digit'
      });
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '50vh' }}>
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </div>
    );
  }

  if (error && !groupInfo) {
    return (
      <div className="container mt-4">
        <Alert variant="danger">
          {error}
        </Alert>
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>💬 Group Discussion</h2>
          {groupInfo && (
            <div>
              <h4 className="text-primary">{groupInfo.name}</h4>
              <p className="text-muted">Course: {groupInfo.course}</p>
            </div>
          )}
        </div>
        <Button variant="outline-secondary" onClick={() => navigate('/dashboard')}>
          ← Back to Dashboard
        </Button>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Messages Display */}
      <Card className="mb-4" style={{ height: '400px', overflowY: 'auto' }}>
        <Card.Body>
          {messages.length === 0 ? (
            <div className="text-center text-muted py-5">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div>
              {messages.map((message) => (
                <div key={message._id} className="mb-3 p-3" style={{ 
                  backgroundColor: message.author._id === currentUser?.id ? '#e3f2fd' : '#f5f5f5',
                  borderRadius: '8px',
                  marginLeft: message.author._id === currentUser?.id ? '20px' : '0',
                  marginRight: message.author._id === currentUser?.id ? '0' : '20px'
                }}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <strong style={{ color: message.author._id === currentUser?.id ? '#1976d2' : '#333' }}>
                        {message.author._id === currentUser?.id ? 'You' : message.author.name}
                      </strong>
                      <small className="text-muted ms-2">
                        {formatTimestamp(message.createdAt)}
                      </small>
                    </div>
                  </div>
                  <div className="mt-2" style={{ whiteSpace: 'pre-wrap' }}>
                    {message.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Message Input Form */}
      <Card>
        <Card.Body>
          <Form onSubmit={handlePostMessage}>
            <Form.Group className="mb-3">
              <Form.Label>Post a message:</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message here..."
                maxLength={1000}
                disabled={posting}
              />
              <Form.Text className="text-muted">
                {newMessage.length}/1000 characters
              </Form.Text>
            </Form.Group>
            <Button 
              type="submit" 
              variant="primary" 
              disabled={posting || !newMessage.trim()}
            >
              {posting ? (
                <>
                  <Spinner as="span" animation="border" size="sm" className="me-2" />
                  Posting...
                </>
              ) : (
                'Post Message'
              )}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Discussion;

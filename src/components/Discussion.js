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
  
  // Session-related state
  const [sessions, setSessions] = useState([]);
  const [showCreateSession, setShowCreateSession] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    title: '',
    description: '',
    dateTime: ''
  });
  
  // Real-time presence state
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef(null);

  // Socket.IO connection effect
  useEffect(() => {
    if (groupId && currentUser) {
      // Initialize socket connection
      socketRef.current = io('http://localhost:3001');

      // Join the group room with user info
      socketRef.current.emit('join-group', {
        groupId,
        userId: currentUser.id,
        userName: currentUser.name
      });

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

      // Listen for session updates
      socketRef.current.on('new-session', (newSession) => {
        setSessions(prev => [...prev, newSession]);
      });

      socketRef.current.on('session-rsvp-update', (data) => {
        setSessions(prev => prev.map(session => 
          session._id === data.sessionId ? data.session : session
        ));
      });

      socketRef.current.on('session-deleted', (data) => {
        setSessions(prev => prev.filter(session => session._id !== data.sessionId));
      });

      // Listen for presence updates
      socketRef.current.on('online-users-updated', (users) => {
        setOnlineUsers(users);
      });

      socketRef.current.on('user-typing', (data) => {
        setTypingUsers(prev => {
          const exists = prev.some(user => user.userId === data.userId);
          if (!exists) {
            return [...prev, data];
          }
          return prev;
        });
      });

      socketRef.current.on('user-stopped-typing', (data) => {
        setTypingUsers(prev => prev.filter(user => user.userId !== data.userId));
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
      fetchSessions();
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

  const fetchSessions = async () => {
    try {
      const response = await axios.get(`/sessions/${groupId}`);
      setSessions(response.data);
    } catch (err) {
      console.error('Error fetching sessions:', err);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    if (!sessionForm.title || !sessionForm.dateTime) return;

    try {
      await axios.post(`/sessions/${groupId}`, sessionForm);
      setSessionForm({ title: '', description: '', dateTime: '' });
      setShowCreateSession(false);
    } catch (err) {
      console.error('Error creating session:', err);
      setError(err.response?.data?.error || 'Error creating session');
    }
  };

  const handleRSVP = async (sessionId, attending) => {
    try {
      await axios.post(`/sessions/${groupId}/sessions/${sessionId}/rsvp`, { attending });
    } catch (err) {
      console.error('Error updating RSVP:', err);
      setError(err.response?.data?.error || 'Error updating RSVP');
    }
  };

  const handleTyping = () => {
    if (socketRef.current && currentUser) {
      socketRef.current.emit('typing-start', {
        groupId,
        userId: currentUser.id,
        userName: currentUser.name
      });

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set new timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        if (socketRef.current && currentUser) {
          socketRef.current.emit('typing-stop', {
            groupId,
            userId: currentUser.id
          });
        }
      }, 3000);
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

      {/* Online Users */}
      <div className="row mb-4">
        <div className="col-md-8">
          <Card className="mb-3">
            <Card.Header className="d-flex justify-content-between align-items-center">
              <span>📅 Upcoming Study Sessions</span>
              <Button 
                variant="outline-primary" 
                size="sm"
                onClick={() => setShowCreateSession(!showCreateSession)}
              >
                + Create Session
              </Button>
            </Card.Header>
            <Card.Body>
              {showCreateSession && (
                <Form onSubmit={handleCreateSession} className="mb-3 p-3 bg-light rounded">
                  <div className="row">
                    <div className="col-md-6">
                      <Form.Group className="mb-2">
                        <Form.Label>Session Title</Form.Label>
                        <Form.Control
                          type="text"
                          value={sessionForm.title}
                          onChange={(e) => setSessionForm({...sessionForm, title: e.target.value})}
                          placeholder="e.g., Chapter 5 Review"
                          required
                        />
                      </Form.Group>
                    </div>
                    <div className="col-md-6">
                      <Form.Group className="mb-2">
                        <Form.Label>Date & Time</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={sessionForm.dateTime}
                          onChange={(e) => setSessionForm({...sessionForm, dateTime: e.target.value})}
                          required
                        />
                      </Form.Group>
                    </div>
                  </div>
                  <Form.Group className="mb-2">
                    <Form.Label>Description (Optional)</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={sessionForm.description}
                      onChange={(e) => setSessionForm({...sessionForm, description: e.target.value})}
                      placeholder="What will you study?"
                    />
                  </Form.Group>
                  <div className="d-flex gap-2">
                    <Button type="submit" variant="primary" size="sm">Create Session</Button>
                    <Button 
                      type="button" 
                      variant="secondary" 
                      size="sm"
                      onClick={() => setShowCreateSession(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </Form>
              )}
              
              {sessions.length === 0 ? (
                <p className="text-muted mb-0">No upcoming sessions. Create one to get started!</p>
              ) : (
                <div>
                  {sessions.map((session) => (
                    <div key={session._id} className="border rounded p-3 mb-2">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1">{session.title}</h6>
                          <p className="text-muted mb-1">
                            📅 {new Date(session.dateTime).toLocaleDateString()} at {new Date(session.dateTime).toLocaleTimeString()}
                          </p>
                          {session.description && (
                            <p className="mb-2">{session.description}</p>
                          )}
                          <small className="text-muted">
                            Created by {session.creator.name} • {session.attendees.length} attending
                          </small>
                        </div>
                        <div className="d-flex gap-1">
                          <Button
                            variant={session.attendees.some(a => a._id === currentUser?.id) ? "success" : "outline-success"}
                            size="sm"
                            onClick={() => handleRSVP(session._id, !session.attendees.some(a => a._id === currentUser?.id))}
                          >
                            {session.attendees.some(a => a._id === currentUser?.id) ? "Going ✓" : "RSVP"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </div>
        
        <div className="col-md-4">
          <Card>
            <Card.Header>
              👥 Online Members ({onlineUsers.length})
            </Card.Header>
            <Card.Body>
              {onlineUsers.length === 0 ? (
                <p className="text-muted mb-0">No one else online</p>
              ) : (
                <div>
                  {onlineUsers.map((user) => (
                    <div key={user.userId} className="d-flex align-items-center mb-2">
                      <span className="badge bg-success rounded-pill me-2">●</span>
                      <span>{user.userName}</span>
                      {user.userId === currentUser?.id && <small className="text-muted ms-1">(You)</small>}
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </div>
      </div>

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
          
          {/* Typing Indicator */}
          {typingUsers.length > 0 && (
            <div className="mt-2 text-muted">
              <small>
                {typingUsers.length === 1 
                  ? `${typingUsers[0].userName} is typing...`
                  : `${typingUsers.map(u => u.userName).join(', ')} are typing...`
                }
              </small>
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
                onChange={(e) => {
                  setNewMessage(e.target.value);
                  handleTyping();
                }}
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

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../context/OnlineStatusContext';
import axios from '../config/axios';
import io from 'socket.io-client';

const Discussion = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { isOnline, status } = useOnlineStatus();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [groupInfo, setGroupInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageRefs = useRef({});
  
  // AI Chat state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiEndRef = useRef(null);
  
  // File upload state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  
  // Real-time presence state
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef(null);
  
  // Pinned resources state
  const [pinnedResources, setPinnedResources] = useState([]);
  const [showAddResourceForm, setShowAddResourceForm] = useState(false);
  const [newResource, setNewResource] = useState({ title: '', url: '', note: '', description: '' });
  const [addingResource, setAddingResource] = useState(false);

  // Socket.IO connection effect
  useEffect(() => {
    if (groupId && currentUser && isOnline) {
      // Initialize socket connection
      const socketUrl = process.env.REACT_APP_SOCKET_URL || process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3001';
      socketRef.current = io(socketUrl);
      const joinData = {
        groupId,
        userId: currentUser.uid,
        userName: currentUser.displayName || currentUser.email?.split('@')[0] || 'User'
      };
      console.log('🔌 Joining group with data:', joinData);
      console.log('👤 Current user object:', currentUser);
      socketRef.current.emit('join-group', joinData);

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

      // Listen for edits
      socketRef.current.on('message-edited', (updated) => {
        setMessages(prev => prev.map(m => m._id === updated._id ? { ...m, ...updated } : m));
      });

      // Listen for deletions
      socketRef.current.on('message-deleted', (deleted) => {
        setMessages(prev => prev.map(m => m._id === deleted._id ? { ...m, ...deleted } : m));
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
          socketRef.current = null;
        }
      };
    } else if (socketRef.current) {
      socketRef.current.emit('leave-group', groupId);
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, [groupId, currentUser, isOnline]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    
    if (currentUser) {
      fetchGroupInfo();
      fetchMessages();
    }
  }, [groupId, currentUser, navigate]);

  const fetchGroupInfo = async () => {
    try {
      const response = await axios.get(`/study-groups/${groupId}`);
      setGroupInfo(response.data);
      setPinnedResources(response.data.pinnedResources || []);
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

  // Live scroll to first matching local message when typing
  useEffect(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return;
    const idx = messages.findIndex(m => {
      const text = (m.content || '').toLowerCase();
      const names = (m.attachments || []).map(a => (a.originalName || '').toLowerCase());
      return text.includes(q) || names.some(n => n.includes(q));
    });
    if (idx !== -1) {
      const id = messages[idx]._id;
      const el = messageRefs.current[id];
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [searchText, messages]);

  const isOwner = () => {
    const uid = currentUser?.uid;
    if (!uid || !groupInfo) return false;
    if (typeof groupInfo.creator === 'string') return groupInfo.creator === uid;
    if (groupInfo.creator && groupInfo.creator.firebaseUid) return groupInfo.creator.firebaseUid === uid;
    if (groupInfo.creator && groupInfo.creator._id) return String(groupInfo.creator._id) === String(uid);
    return false;
  };

  const canEdit = (m) => {
    const uid = currentUser?.uid;
    if (!uid) return false;
    const isAuthor = m.author === uid;
    const withinWindow = (Date.now() - new Date(m.createdAt).getTime()) <= 10 * 60 * 1000;
    return (isAuthor && withinWindow) || isOwner();
  };

  const canDelete = (m) => {
    const uid = currentUser?.uid;
    if (!uid) return false;
    const isAuthor = m.author === uid;
    const withinWindow = (Date.now() - new Date(m.createdAt).getTime()) <= 10 * 60 * 1000;
    return (isAuthor && withinWindow) || isOwner();
  };

  const startEdit = (m) => {
    setEditingId(m._id);
    setEditingText(m.content || '');
  };

  const submitEdit = async (m) => {
    if (!editingText.trim()) return;
    try {
      const { data } = await axios.patch(`/messages/${groupId}/${m._id}`, { content: editingText.trim() });
      setMessages(prev => prev.map(x => x._id === m._id ? { ...x, ...data } : x));
      setEditingId(null);
      setEditingText('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to edit message');
    }
  };

  const deleteMessage = async (m) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      const { data } = await axios.delete(`/messages/${groupId}/${m._id}`, { data: { reason: isOwner() ? 'moderator-delete' : 'author-delete' } });
      setMessages(prev => prev.map(x => x._id === m._id ? { ...x, ...data } : x));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete message');
    }
  };


  const handleTyping = () => {
    if (socketRef.current && currentUser) {
      socketRef.current.emit('typing-start', {
        groupId,
        userId: currentUser.uid,
        userName: currentUser.displayName || currentUser.email?.split('@')[0] || 'User'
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
            userId: currentUser.uid
          });
        }
      }, 3000);
    }
  };

  const handlePostMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && selectedFiles.length === 0) return;

    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', newMessage.trim());
      
      // Add selected files to form data
      selectedFiles.forEach(file => {
        formData.append('files', file);
      });

      console.log('🚀 Sending message:', {
        content: newMessage.trim(),
        filesCount: selectedFiles.length,
        files: selectedFiles.map(f => ({ name: f.name, size: f.size, type: f.type }))
      });

      await axios.post(`/messages/${groupId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Clear form
      setNewMessage('');
      setSelectedFiles([]);
      setError('');
    } catch (err) {
      console.error('Error posting message:', err);
      setError(err.response?.data?.error || 'Error posting message. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  // File handling functions
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 
                         'application/pdf', 'text/plain', 'application/msword', 
                         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                         'video/mp4', 'audio/mpeg', 'application/zip'];
      return validTypes.includes(file.type) && file.size <= 10 * 1024 * 1024; // 10MB limit
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles].slice(0, 5)); // Max 5 files
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect({ target: { files: e.dataTransfer.files } });
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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

  // AI Chat handlers
  const handleAiSend = async (e) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;

    const userMessage = { role: 'user', content: aiInput.trim() };
    setAiMessages(prev => [...prev, userMessage]);
    setAiInput('');
    setAiLoading(true);

    try {
      const token = await currentUser.getIdToken();
      const response = await axios.post('/ai/chat', {
        message: userMessage.content,
        conversationHistory: aiMessages,
        groupContext: groupInfo ? { courseName: groupInfo.courseName || groupInfo.name } : null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const aiMessage = { role: 'assistant', content: response.data.response };
      setAiMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.error('AI chat error:', err);
      const errorMsg = { 
        role: 'assistant', 
        content: err.response?.data?.error || 'Sorry, I encountered an error. Please try again.' 
      };
      setAiMessages(prev => [...prev, errorMsg]);
    } finally {
      setAiLoading(false);
    }
  };

  // Auto-scroll AI chat
  useEffect(() => {
    if (aiOpen) {
      aiEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages, aiOpen]);

  // Get all group members with online status - memoized to recalculate when status changes
  const membersWithStatus = useMemo(() => {
    if (!groupInfo) return [];

    const allMembers = [];
    const onlineUserIds = new Set(onlineUsers.map(u => String(u.userId)));
    const addedUserIds = new Set();

    const getUserId = (user) => {
      if (!user) return null;
      if (typeof user === 'string') return user;
      return String(user._id || user.firebaseUid || user.id || user.uid || user);
    };

    const currentUserId = currentUser ? getUserId(currentUser) : null;

    const getUserName = (user, fallback = 'Member') => {
      if (!user) return fallback;
      if (typeof user === 'string') return fallback;
      return user.name || fallback;
    };

    const creatorId = getUserId(groupInfo.creator);

    if (creatorId) {
      const creatorName = getUserName(groupInfo.creator, groupInfo.creatorName || 'Owner');
      const creatorIdStr = String(creatorId);
      // For current user (if they're the creator), use their actual status setting
      if (currentUserId === creatorIdStr) {
        // Current user's status is based on their status setting, not socket
        allMembers.push({
          userId: creatorIdStr,
          userName: creatorName,
          isOnline: status === 'online' && socketRef.current?.connected, // Only online if status is 'online' AND connected
          isCreator: true,
          userStatus: status // Store the actual status
        });
      } else {
        // For other creators, use socket.io online status
        const creatorIsOnline = onlineUserIds.has(creatorIdStr);
        allMembers.push({
          userId: creatorIdStr,
          userName: creatorName,
          isOnline: creatorIsOnline,
          isCreator: true
        });
      }
      addedUserIds.add(creatorIdStr);
    }

    if (Array.isArray(groupInfo.members)) {
      groupInfo.members.forEach((member) => {
        const memberId = getUserId(member);
        if (memberId) {
          const memberIdStr = String(memberId);
          if (!addedUserIds.has(memberIdStr)) {
            const memberName = getUserName(member, 'Member');
            // For current user, use their actual status setting
            if (currentUserId === memberIdStr) {
              allMembers.push({
                userId: memberIdStr,
                userName: memberName,
                isOnline: status === 'online' && socketRef.current?.connected, // Only online if status is 'online' AND connected
                isCreator: false,
                userStatus: status // Store the actual status
              });
            } else {
              // For other members, use socket.io online status
              const memberIsOnline = onlineUserIds.has(memberIdStr);
              allMembers.push({
                userId: memberIdStr,
                userName: memberName,
                isOnline: memberIsOnline,
                isCreator: false
              });
            }
            addedUserIds.add(memberIdStr);
          }
        }
      });
    }

    if (currentUserId && !addedUserIds.has(currentUserId)) {
      const currentUserName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'You';
      // Current user's status is based on their status setting
      allMembers.push({
        userId: currentUserId,
        userName: currentUserName,
        isOnline: status === 'online' && socketRef.current?.connected, // Only online if status is 'online' AND connected
        isCreator: false,
        userStatus: status // Store the actual status for display
      });
      addedUserIds.add(currentUserId);
    }

    return allMembers.sort((a, b) => {
      if (a.isOnline !== b.isOnline) return b.isOnline - a.isOnline;
      if (a.isCreator !== b.isCreator) return b.isCreator - a.isCreator;
      return a.userName.localeCompare(b.userName);
    });
  }, [groupInfo, onlineUsers, currentUser, status, isOnline]); // Removed socketRef - refs don't trigger re-renders
>>>>>>> 9709555 (feat: Add request logging and user presence status system)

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
    <div className="container mt-4" style={{ position: 'relative' }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>💬 Group Discussion</h2>
          {groupInfo && (
            <div>
              <h4 className="text-primary">{groupInfo.name}</h4>
            </div>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          <Button 
            variant={aiOpen ? "primary" : "outline-primary"} 
            onClick={() => setAiOpen(!aiOpen)}
            className="me-2"
          >
            🤖 {aiOpen ? 'Close' : 'Ask'} AI
          </Button>
          <Button variant="outline-secondary" onClick={() => navigate('/dashboard')}>
            ← Back to Dashboard
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* All Group Members */}
      <div className="row mb-4">
        <div className="col-md-4">
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <strong>👥 Group Members</strong>
              <span className="badge bg-light text-primary ms-2">
                {onlineUsers.length}/{membersWithStatus.length} online
              </span>
            </Card.Header>
            <Card.Body>
              {!groupInfo ? (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">Loading members...</p>
                </div>
              ) : membersWithStatus.length === 0 ? (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">No members found</p>
                </div>
              ) : (
                <div key={`members-${status}`}>
                  {membersWithStatus.map((member) => {
                    const getUserId = (user) => {
                      if (!user) return null;
                      if (typeof user === 'string') return user;
                      return String(user._id || user.firebaseUid || user.id || user.uid || user);
                    };
                    const currentUserId = currentUser ? getUserId(currentUser) : null;
                    const isCurrentUser = member.userId === currentUserId;
                    let statusColor = '#9ca3af'; // Default: offline (light grey)
                    let statusTitle = 'Offline';
                    
                    if (isCurrentUser) {
                      // For current user, ALWAYS use the status directly from context (this ensures it updates immediately)
                      // Don't rely on member.userStatus - use the live status from context
                      if (status === 'online') {
                        // Online: always show green when status is set to online
                        statusColor = '#10b981';
                        statusTitle = socketRef.current?.connected ? 'Online' : 'Online (not connected)';
                      } else if (status === 'busy') {
                        // Busy: always red
                        statusColor = '#ef4444';
                        statusTitle = 'Busy';
                      } else {
                        // Offline: always grey
                        statusColor = '#9ca3af';
                        statusTitle = 'Offline';
                      }
                    } else {
                      // For other users, show their online status from socket.io
                      if (member.isOnline) {
                        statusColor = '#10b981';
                        statusTitle = 'Online';
                      } else {
                        statusColor = '#9ca3af';
                        statusTitle = 'Offline';
                      }
                    }
                    
                    return (
                      <div 
                        key={member.userId} 
                        className="d-flex align-items-center mb-2 p-2 rounded"
                        style={{ 
                          backgroundColor: isCurrentUser ? '#e3f2fd' : 'transparent',
                          transition: 'background-color 0.2s ease'
                        }}
                      >
                        <span 
                          className="badge rounded-pill me-2"
                          style={{ 
                            width: '10px', 
                            height: '10px', 
                            padding: '4px',
                            backgroundColor: statusColor,
                            border: `1px solid ${statusColor}40`,
                            boxShadow: `0 0 0 2px ${statusColor}20, 0 0 6px ${statusColor}40`
                          }}
                          title={statusTitle}
                        >
                          ●
                        </span>
                        <span className="flex-grow-1">
                          <strong>{member.userName}</strong>
                          {member.isCreator && (
                            <small className="text-muted ms-1">(Owner)</small>
                          )}
                          {isCurrentUser && (
                            <small className="text-primary ms-1 fw-bold">(You)</small>
                          )}
                        </span>
                    </div>
                    );
                  })}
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
                <div key={message._id} ref={(el)=>{ if (el) messageRefs.current[message._id] = el; }} className="mb-3 p-3" style={{ 
                  backgroundColor: message.author === currentUser?.uid ? '#e3f2fd' : '#f5f5f5',
                  borderRadius: '8px',
                  marginLeft: message.author === currentUser?.uid ? '20px' : '0',
                  marginRight: message.author === currentUser?.uid ? '0' : '20px'
                }}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <strong style={{ color: message.author === currentUser?.uid ? '#1976d2' : '#333' }}>
                        {message.author === currentUser?.uid ? 'You' : (message.authorName || 'User')}
                      </strong>
                      <small className="text-muted ms-2">
                        {formatTimestamp(message.createdAt)}
                      </small>
                      {message.editedAt && (
                        <small className="text-muted ms-2">(Edited)</small>
                      )}
                      {message.isDeleted && (
                        <small className="text-muted ms-2">(Deleted)</small>
                      )}
                    </div>
                    <div>
                      {!message.isDeleted && canEdit(message) && (
                        <>
                          {editingId === message._id ? (
                            <>
                              <Button size="sm" variant="success" className="me-2" onClick={()=>submitEdit(message)}>Save</Button>
                              <Button size="sm" variant="outline-secondary" onClick={()=>{ setEditingId(null); setEditingText(''); }}>Cancel</Button>
                            </>
                          ) : (
                            <Button size="sm" variant="outline-primary" className="me-2" onClick={()=>startEdit(message)}>Edit</Button>
                          )}
                        </>
                      )}
                      {!message.isDeleted && canDelete(message) && (
                        <Button size="sm" variant="outline-danger" onClick={()=>deleteMessage(message)}>Delete</Button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2" style={{ whiteSpace: 'pre-wrap' }}>
                    {message.isDeleted ? (
                      <span className="text-muted">Message deleted by {message.deletedBy === currentUser?.uid ? 'you' : 'author'}.</span>
                    ) : (
                      editingId === message._id ? (
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={editingText}
                          onChange={(e)=>setEditingText(e.target.value)}
                          maxLength={1000}
                        />
                      ) : (
                        message.content
                      )
                    )}
                  </div>
                  
                  {/* Display attachments */}
                  {!message.isDeleted && message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2">
                      {message.attachments.map((attachment, index) => (
                        <div key={index} className="mb-2">
                          {attachment.fileType === 'image' ? (
                            <div>
                              <img 
                                src={`${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3001'}${attachment.filePath}`}
                                alt={attachment.originalName}
                                style={{ 
                                  maxWidth: '300px', 
                                  maxHeight: '200px', 
                                  borderRadius: '8px',
                                  cursor: 'pointer'
                                }}
                                onClick={() => window.open(`${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3001'}${attachment.filePath}`, '_blank')}
                              />
                              <div className="text-muted small mt-1">
                                📷 {attachment.originalName}
                              </div>
                            </div>
                          ) : (
                            <div className="d-flex align-items-center p-2 border rounded" style={{ backgroundColor: '#f8f9fa' }}>
                              <div className="me-2">
                                {attachment.fileType === 'document' && '📄'}
                                {attachment.fileType === 'media' && '🎥'}
                                {attachment.fileType === 'file' && '📎'}
                              </div>
                              <div className="flex-grow-1">
                                <div className="fw-bold">{attachment.originalName}</div>
                                <div className="text-muted small">
                                  {formatFileSize(attachment.fileSize)}
                                </div>
                              </div>
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => window.open(`${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:3001'}${attachment.filePath}`, '_blank')}
                              >
                                Download
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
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

      {/* Local Search above message composer */}
      <Card className="mb-3" style={{ background: '#f8fafc', border: '1px solid #e5e7eb' }}>
        <Card.Body>
          <Form.Group>
            <Form.Control
              type="text"
              className="form-control"
              style={{ borderWidth: 2, borderColor: '#94a3b8', borderRadius: 12 }}
              placeholder="Search messages"
              value={searchText}
              onChange={(e)=>setSearchText(e.target.value)}
            />
          </Form.Group>
        </Card.Body>
      </Card>

      {/* Resources Panel */}
      <Card className="mb-4">
        <Card.Header className="bg-info text-white d-flex justify-content-between align-items-center">
          <strong>📌 Pinned Resources</strong>
          {(pinnedResources?.length || 0) < 5 && (
            <Button
              type="button"
              variant="light"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowAddResourceForm(prev => !prev);
              }}
            >
              {showAddResourceForm ? 'Cancel' : '+ Add Resource'}
            </Button>
          )}
        </Card.Header>
        <Card.Body>
          {showAddResourceForm && (
            <Card className="mb-3" style={{ backgroundColor: '#f8f9fa' }}>
              <Card.Body>
                <Form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newResource.title.trim()) {
                      setError('Title is required');
                      return;
                    }
                    if (!newResource.url.trim() && !newResource.note.trim()) {
                      setError('Either URL or note must be provided');
                      return;
                    }

                    setAddingResource(true);
                    setError('');
                    try {
                      const response = await axios.post(
                        `/study-groups/${groupId}/pinned-resources`,
                        {
                          title: newResource.title.trim(),
                          url: newResource.url.trim(),
                          note: newResource.note.trim(),
                          description: newResource.description.trim()
                        }
                      );
                      setPinnedResources(response.data.pinnedResources || []);
                      setNewResource({ title: '', url: '', note: '', description: '' });
                      setShowAddResourceForm(false);
                    } catch (err) {
                      console.error('Error adding resource:', err);
                      setError(err.response?.data?.error || 'Failed to add resource');
                    } finally {
                      setAddingResource(false);
                    }
                  }}
                >
                  <Form.Group className="mb-2">
                    <Form.Label>Title *</Form.Label>
                    <Form.Control
                      type="text"
                      value={newResource.title}
                      onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                      placeholder="Resource title"
                      required
                    />
                  </Form.Group>
                  <Form.Group className="mb-2">
                    <Form.Label>URL</Form.Label>
                    <Form.Control
                      type="url"
                      value={newResource.url}
                      onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
                      placeholder="https://example.com"
                    />
                    <Form.Text className="text-muted">Or provide a note below</Form.Text>
                  </Form.Group>
                  <Form.Group className="mb-2">
                    <Form.Label>Note</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={newResource.note}
                      onChange={(e) => setNewResource({ ...newResource, note: e.target.value })}
                      placeholder="Text note or information"
                    />
                    <Form.Text className="text-muted">Provide either URL or note</Form.Text>
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Description (optional)</Form.Label>
                    <Form.Control
                      type="text"
                      value={newResource.description}
                      onChange={(e) => setNewResource({ ...newResource, description: e.target.value })}
                      placeholder="Brief description"
                    />
                  </Form.Group>
                  <div className="d-flex gap-2">
                    <Button type="submit" variant="primary" size="sm" disabled={addingResource}>
                      {addingResource ? (
                        <>
                          <Spinner as="span" animation="border" size="sm" className="me-2" />
                          Adding...
                        </>
                      ) : (
                        'Add Resource'
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => {
                        setShowAddResourceForm(false);
                        setNewResource({ title: '', url: '', note: '', description: '' });
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          )}

          {pinnedResources.length === 0 ? (
            <div className="text-center text-muted py-3">
              <p className="mb-0">No pinned resources yet. Add one to get started!</p>
            </div>
          ) : (
            <div className="row">
              {pinnedResources.map((resource) => {
                const currentUserId = currentUser?.id || currentUser?._id || currentUser?.uid;
                const canDelete =
                  currentUserId &&
                  (String(resource.addedBy?._id || resource.addedBy) === String(currentUserId) ||
                   String(groupInfo?.creator?._id || groupInfo?.creator) === String(currentUserId));

                return (
                  <div key={resource._id} className="col-md-6 mb-3">
                    <Card style={{ height: '100%' }}>
                      <Card.Body>
                        <div className="d-flex justify-content-between align-items-start">
                          <div className="flex-grow-1">
                            <h6 className="mb-2">{resource.title}</h6>
                            {resource.description && (
                              <p className="text-muted small mb-2">{resource.description}</p>
                            )}
                            {resource.url ? (
                              <a
                                href={resource.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-primary me-2"
                              >
                                🔗 Open Link
                              </a>
                            ) : resource.note ? (
                              <div className="bg-light p-2 rounded small mb-2" style={{ whiteSpace: 'pre-wrap' }}>
                                {resource.note}
                              </div>
                            ) : null}
                            <small className="text-muted d-block mt-2">
                              Added by {resource.addedBy?.name || 'Unknown'}
                            </small>
                          </div>
                          {canDelete && (
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={async () => {
                                if (window.confirm('Are you sure you want to delete this resource?')) {
                                  try {
                                    const response = await axios.delete(
                                      `/study-groups/${groupId}/pinned-resources/${resource._id}`
                                    );
                                    setPinnedResources(response.data.pinnedResources || []);
                                  } catch (err) {
                                    console.error('Error deleting resource:', err);
                                    setError(err.response?.data?.error || 'Failed to delete resource');
                                  }
                                }
                              }}
                            >
                              ×
                            </Button>
                          )}
                        </div>
                      </Card.Body>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
          {pinnedResources.length >= 5 && (
            <div className="alert alert-info mb-0 mt-3">
              <small>Maximum of 5 pinned resources reached. Remove one to add another.</small>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Message Input Form */}
      <Card>
        <Card.Body>
          <Form onSubmit={handlePostMessage}>
            {/* File Upload Area */}
            <div 
              className={`mb-3 p-3 border-2 border-dashed rounded ${
                dragActive ? 'border-primary bg-light' : 'border-secondary'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              style={{ cursor: 'pointer' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.txt,.mp4,.mp3,.zip"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
              <div className="text-center">
                <div className="mb-2">
                  📎 <strong>Click or drag files here</strong>
                </div>
                <div className="text-muted small">
                  Images, PDFs, Documents, Media files (Max 10MB each, 5 files max)
                </div>
              </div>
            </div>

            {/* Selected Files */}
            {selectedFiles.length > 0 && (
              <div className="mb-3">
                <div className="text-muted small mb-2">Selected Files:</div>
                {selectedFiles.map((file, index) => (
                  <div key={index} className="d-flex align-items-center justify-content-between p-2 bg-light rounded mb-1">
                    <div className="d-flex align-items-center">
                      <span className="me-2">
                        {file.type.startsWith('image/') ? '🖼️' : 
                         file.type.includes('pdf') ? '📄' :
                         file.type.includes('video/') ? '🎥' :
                         file.type.includes('audio/') ? '🎵' : '📎'}
                      </span>
                      <div>
                        <div className="fw-bold small">{file.name}</div>
                        <div className="text-muted small">{formatFileSize(file.size)}</div>
                      </div>
                    </div>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                    >
                      ✕
                    </Button>
                  </div>
                ))}
              </div>
            )}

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
                placeholder="Type your message here... (optional if uploading files)"
                maxLength={1000}
                disabled={posting}
              />
              <Form.Text className="text-muted">
                {newMessage.length}/1000 characters
              </Form.Text>
            </Form.Group>
            <div className="d-flex justify-content-between align-items-center">
              <Button 
                type="submit" 
                variant="primary" 
                disabled={posting || (!newMessage.trim() && selectedFiles.length === 0)}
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
              <Button 
                variant="outline-secondary" 
                onClick={() => fetchMessages()}
                disabled={posting}
              >
                🔄 Refresh
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>

      {/* AI Chat Sidebar */}
      {aiOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: '400px',
          height: '100vh',
          backgroundColor: 'white',
          boxShadow: '-4px 0 12px rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Header */}
          <div style={{
            padding: '20px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h5 style={{ margin: 0 }}>🤖 AI Study Assistant</h5>
            <Button 
              variant="light" 
              size="sm" 
              onClick={() => setAiOpen(false)}
              style={{ borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}
            >
              ✕
            </Button>
          </div>

          {/* Chat Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            backgroundColor: '#f8f9fa'
          }}>
            {aiMessages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#666' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🤖</div>
                <h6>Hi! I'm your AI study assistant</h6>
                <p style={{ fontSize: '0.9rem', marginTop: '8px' }}>
                  Ask me anything about your studies, get explanations, or request study tips!
                </p>
              </div>
            ) : (
              <>
                {aiMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    style={{
                      marginBottom: '16px',
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '80%',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        backgroundColor: msg.role === 'user' ? '#667eea' : 'white',
                        color: msg.role === 'user' ? 'white' : '#333',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word'
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {aiLoading && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '16px' }}>
                    <div style={{
                      padding: '12px 16px',
                      borderRadius: '12px',
                      backgroundColor: 'white',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      <Spinner animation="border" size="sm" /> Thinking...
                    </div>
                  </div>
                )}
                <div ref={aiEndRef} />
              </>
            )}
          </div>

          {/* Input Form */}
          <div style={{
            padding: '16px',
            borderTop: '1px solid #dee2e6',
            backgroundColor: 'white'
          }}>
            <Form onSubmit={handleAiSend}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Form.Control
                  type="text"
                  placeholder="Ask me anything..."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  disabled={aiLoading}
                  style={{ flex: 1 }}
                />
                <Button 
                  type="submit" 
                  variant="primary" 
                  disabled={!aiInput.trim() || aiLoading}
                  style={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: 'none'
                  }}
                >
                  Send
                </Button>
              </div>
            </Form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Discussion;

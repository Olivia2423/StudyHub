const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // Ensure you have bcryptjs installed for password hashing
const User = require('./models/User'); // Assuming you have a User model

const app = express();
const server = http.createServer(app);

// Configure allowed origins for production and development
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ["http://localhost:3000", "http://localhost:3002", "http://localhost:3003"];

const io = socketIo(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

console.log("Connecting to Mongo URI:", process.env.MONGO_URI);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB Connected'))
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1); // Exit the process if MongoDB is not connected
});

// Routes
// User registration route
app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;

  // Input validation
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    // Check if the user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered' });
    }
    // Create a new user (password will be hashed by the User model pre-save hook)
    const newUser = new User({
      email,
      password,
      name
    });

    // Save the user to the database
    await newUser.save();

    // Generate token (JWT)
    const token = jwt.sign(
      { id: newUser._id, email: newUser.email, name: newUser.name },
      process.env.JWT_SECRET, 
      { expiresIn: '1h' }
    );

    // Respond with the user data and token
    res.status(201).json({ token, user: newUser });

  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: 'Server error, please try again' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  // Validate input
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Unregistered Email' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});


// Store online users per group
const onlineUsers = new Map(); // groupId -> Set of {socketId, userId, userName}
const typingUsers = new Map(); // groupId -> Set of {userId, userName}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join a study group room with user info
  socket.on('join-group', (data) => {
    console.log('📥 Received join-group data:', data);
    const { groupId, userId, userName } = data;
    socket.join(groupId);
    socket.groupId = groupId;
    socket.userId = userId;
    socket.userName = userName;

    // Add user to online users
    if (!onlineUsers.has(groupId)) {
      onlineUsers.set(groupId, new Set());
    }
    onlineUsers.get(groupId).add({
      socketId: socket.id,
      userId,
      userName
    });

    // Broadcast updated online users list
    const onlineUsersList = Array.from(onlineUsers.get(groupId) || [])
      .map(user => ({ userId: user.userId, userName: user.userName }))
      .filter((user, index, self) => 
        index === self.findIndex(u => u.userId === user.userId)
      ); // Remove duplicates

    io.to(groupId).emit('online-users-updated', onlineUsersList);
    console.log(`User ${userName} (${socket.id}) joined group ${groupId}`);
  });

  // Handle typing indicators
  socket.on('typing-start', (data) => {
    const { groupId, userId, userName } = data;
    if (!typingUsers.has(groupId)) {
      typingUsers.set(groupId, new Set());
    }
    
    typingUsers.get(groupId).add({ userId, userName });
    
    // Broadcast to others in the group (not the sender)
    socket.to(groupId).emit('user-typing', { userId, userName });
  });

  socket.on('typing-stop', (data) => {
    const { groupId, userId } = data;
    if (typingUsers.has(groupId)) {
      const groupTyping = typingUsers.get(groupId);
      for (let user of groupTyping) {
        if (user.userId === userId) {
          groupTyping.delete(user);
          break;
        }
      }
    }
    
    // Broadcast to others in the group
    socket.to(groupId).emit('user-stopped-typing', { userId });
  });

  // Leave a study group room
  socket.on('leave-group', (groupId) => {
    socket.leave(groupId);
    removeUserFromGroup(socket, groupId);
    console.log(`User ${socket.userName} left group ${groupId}`);
  });

  socket.on('disconnect', () => {
    if (socket.groupId) {
      removeUserFromGroup(socket, socket.groupId);
    }
    console.log('User disconnected:', socket.id);
  });

  // Helper function to remove user from online lists
  function removeUserFromGroup(socket, groupId) {
    if (onlineUsers.has(groupId)) {
      const groupUsers = onlineUsers.get(groupId);
      for (let user of groupUsers) {
        if (user.socketId === socket.id) {
          groupUsers.delete(user);
          break;
        }
      }

      // Broadcast updated online users list
      const onlineUsersList = Array.from(groupUsers)
        .map(user => ({ userId: user.userId, userName: user.userName }))
        .filter((user, index, self) => 
          index === self.findIndex(u => u.userId === user.userId)
        );

      io.to(groupId).emit('online-users-updated', onlineUsersList);
    }

    // Remove from typing users
    if (typingUsers.has(groupId)) {
      const groupTyping = typingUsers.get(groupId);
      for (let user of groupTyping) {
        if (user.userId === socket.userId) {
          groupTyping.delete(user);
          socket.to(groupId).emit('user-stopped-typing', { userId: socket.userId });
          break;
        }
      }
    }
  }
});

// Make io available to routes
app.set('io', io);

// Routes for other endpoints (e.g., study groups)
app.use('/api/study-groups', require('./routes/studyGroups'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/sessions', require('./routes/sessionRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));

// Serve static files from React app in production
if (process.env.NODE_ENV === 'production') {
  // Serve static files from the React app
  app.use(express.static(path.join(__dirname, 'build')));
  
  // Handle React routing, return all requests to React app
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
  });
}

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

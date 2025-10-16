const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const logger = require('./utils/logger');
const requestLogger = require('./middleware/requestLogger');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // Ensure you have bcryptjs installed for password hashing
const User = require('./models/User'); // Assuming you have a User model

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

logger.info('Starting server');
logger.debug('Connecting to Mongo URI:', process.env.MONGO_URI);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => logger.info('MongoDB Connected'))
.catch(err => {
  logger.error('MongoDB connection error:', err);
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
    logger.error('Registration error:', err);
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
    logger.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});


// Routes for other endpoints (e.g., study groups)
app.use('/api/study-groups', require('./routes/studyGroups'));
app.use('/api/messages', require('./routes/messageRoutes'));

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));

// Process-level error handlers
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
});

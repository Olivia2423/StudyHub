const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // Ensure you have bcryptjs installed for password hashing
const User = require('./models/User'); // Assuming you have a User model

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create a new user
    const newUser = new User({
      email,
      password: hashedPassword,
      name
    });

    // Save the user to the database
    await newUser.save();

    // Generate token (JWT)
    const token = jwt.sign(
      { id: newUser._id, email: newUser.email },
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

// Routes for other endpoints (e.g., study groups)
app.use('/api/study-groups', require('./routes/studyGroups'));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

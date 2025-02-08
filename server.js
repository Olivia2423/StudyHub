require('dotenv').config();  // Load environment variables
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json()); // Enable JSON parsing
app.use(cors()); // Enable CORS for API requests

// 📌 Import the Study Groups Route
const studyGroupRoutes = require('./routes/studyGroups');

// 📌 Use the Route with a Base Path
app.use('/api/study-groups', studyGroupRoutes);

// 📌 Connect to MongoDB Atlas (Removed deprecated options)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// 📌 Basic API Check Route
app.get('/', (req, res) => {
  res.send('StudyHub Backend is Running');
});

// 📌 Fix "Port Already in Use" Issue by Using a Dynamic Port
const PORT = process.env.PORT || 5001;  // Change to 5001 if 5000 is in use
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));



const express = require('express');
const router = express.Router();
const StudyGroup = require('../models/StudyGroup');

// Create a new study group
router.post('/create', async (req, res) => {
  try {
    const { name, course, members } = req.body;
    const newGroup = new StudyGroup({ name, course, members });
    await newGroup.save();
    res.status(201).json(newGroup);
  } catch (error) {
    res.status(500).json({ error: 'Error creating study group' });
  }
});

// Get all study groups
router.get('/', async (req, res) => {
  try {
    const groups = await StudyGroup.find();
    res.status(200).json(groups);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching study groups' });
  }
});

// Update a study group
router.put('/update/:id', async (req, res) => {
  try {
    const updatedGroup = await StudyGroup.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(updatedGroup);
  } catch (error) {
    res.status(500).json({ error: 'Error updating study group' });
  }
});

// Delete a study group
router.delete('/delete/:id', async (req, res) => {
  try {
    await StudyGroup.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Study group deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting study group' });
  }
});

module.exports = router;


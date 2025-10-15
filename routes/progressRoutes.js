const express = require('express');
const router = express.Router();
const Progress = require('../models/Progress');
const auth = require('../middleware/firebaseAuth');

// Get user's progress
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user?.firebaseUid || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    let progress = await Progress.findOne({ userId });
    
    if (!progress) {
      // Create default progress for new user
      progress = new Progress({
        userId,
        goalMinutesPerWeek: 300,
        sessionsCompleted: 0,
        totalMinutes: 0,
        streakDays: 0,
        lastStudyDate: null,
        logs: []
      });
      await progress.save();
    }

    res.json(progress);
  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
});

// Update user's progress
router.put('/', auth, async (req, res) => {
  try {
    const userId = req.user?.firebaseUid || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const {
      goalMinutesPerWeek,
      sessionsCompleted,
      totalMinutes,
      streakDays,
      lastStudyDate,
      logs
    } = req.body;

    const updateData = {};
    if (goalMinutesPerWeek !== undefined) updateData.goalMinutesPerWeek = goalMinutesPerWeek;
    if (sessionsCompleted !== undefined) updateData.sessionsCompleted = sessionsCompleted;
    if (totalMinutes !== undefined) updateData.totalMinutes = totalMinutes;
    if (streakDays !== undefined) updateData.streakDays = streakDays;
    if (lastStudyDate !== undefined) updateData.lastStudyDate = lastStudyDate;
    if (logs !== undefined) updateData.logs = logs;

    const progress = await Progress.findOneAndUpdate(
      { userId },
      updateData,
      { new: true, upsert: true }
    );

    res.json(progress);
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(500).json({ error: 'Failed to update progress' });
  }
});

// Log a study session
router.post('/log-session', auth, async (req, res) => {
  try {
    const userId = req.user?.firebaseUid || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const { minutes } = req.body;
    
    if (!minutes || minutes <= 0) {
      return res.status(400).json({ error: 'Valid minutes required' });
    }

    let progress = await Progress.findOne({ userId });
    
    if (!progress) {
      progress = new Progress({
        userId,
        goalMinutesPerWeek: 300,
        sessionsCompleted: 0,
        totalMinutes: 0,
        streakDays: 0,
        lastStudyDate: null,
        logs: []
      });
    }

    // Add new log entry
    const newLog = {
      date: new Date(),
      minutes: parseInt(minutes)
    };

    progress.logs.unshift(newLog); // Add to beginning
    progress.sessionsCompleted += 1;
    progress.totalMinutes += parseInt(minutes);

    // Update streak logic
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayISO = yesterday.toISOString().split('T')[0];

    if (!progress.lastStudyDate) {
      progress.streakDays = 1;
    } else if (progress.lastStudyDate === today) {
      // Already studied today, keep current streak
    } else if (progress.lastStudyDate === yesterdayISO) {
      progress.streakDays += 1;
    } else {
      progress.streakDays = 1;
    }
    
    progress.lastStudyDate = today;

    await progress.save();
    res.json(progress);
  } catch (error) {
    console.error('Error logging session:', error);
    res.status(500).json({ error: 'Failed to log session' });
  }
});

module.exports = router;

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

// Calculate progress rating (0-100 score)
function calculateRating(progress) {
  if (!progress) return 0;
  
  // Weighted factors:
  // - Consistency (streak): 40%
  // - Total study time: 30%
  // - Sessions completed: 20%
  // - Weekly goal achievement: 10%
  
  const streakScore = Math.min(100, (progress.streakDays || 0) * 5); // 20 days = 100
  const timeScore = Math.min(100, (progress.totalMinutes || 0) / 30); // 3000 min = 100
  const sessionScore = Math.min(100, (progress.sessionsCompleted || 0) * 2); // 50 sessions = 100
  
  // Weekly goal achievement
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(now.getDate() - 6);
  const weeklyMinutes = (progress.logs || []).reduce((sum, log) => {
    const when = new Date(log.date);
    return when >= cutoff ? sum + (log.minutes || 0) : sum;
  }, 0);
  const goalScore = Math.min(100, (weeklyMinutes / Math.max(1, progress.goalMinutesPerWeek || 1)) * 100);
  
  const rating = Math.round(
    streakScore * 0.4 + 
    timeScore * 0.3 + 
    sessionScore * 0.2 + 
    goalScore * 0.1
  );
  
  return Math.min(100, Math.max(0, rating));
}

// Get user's progress rating
router.get('/rating', auth, async (req, res) => {
  try {
    const userId = req.user?.firebaseUid || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    let progress = await Progress.findOne({ userId });
    
    if (!progress) {
      return res.json({ rating: 0, level: 'Beginner', message: 'Start logging sessions to build your rating!' });
    }

    const rating = calculateRating(progress);
    
    let level = 'Beginner';
    let message = 'Keep going!';
    
    if (rating >= 80) {
      level = 'Expert';
      message = '🔥 Outstanding! You\'re crushing it!';
    } else if (rating >= 60) {
      level = 'Advanced';
      message = '⭐ Great work! Keep up the momentum!';
    } else if (rating >= 40) {
      level = 'Intermediate';
      message = '📈 You\'re making progress!';
    } else if (rating >= 20) {
      level = 'Novice';
      message = '💪 Good start! Stay consistent!';
    }

    res.json({ rating, level, message, progress });
  } catch (error) {
    console.error('Error calculating rating:', error);
    res.status(500).json({ error: 'Failed to calculate rating' });
  }
});

// Get global leaderboard (all users)
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const userId = req.user?.firebaseUid || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Invalid user token' });
    }

    const allProgress = await Progress.find({}).lean();
    
    // Calculate rating for each user
    const ranked = allProgress.map(p => ({
      userId: p.userId,
      totalMinutes: p.totalMinutes || 0,
      sessionsCompleted: p.sessionsCompleted || 0,
      streakDays: p.streakDays || 0,
      rating: calculateRating(p)
    }))
    .sort((a, b) => b.rating - a.rating)
    .map((item, index) => ({ ...item, rank: index + 1 }));

    const topUsers = ranked.slice(0, parseInt(limit, 10));
    const currentUserRank = ranked.find(r => r.userId === userId);

    res.json({
      leaderboard: topUsers,
      currentUser: currentUserRank || { userId, rank: ranked.length + 1, rating: 0 }
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

module.exports = router;

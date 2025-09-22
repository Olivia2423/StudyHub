import React, { useEffect, useMemo, useState } from 'react';
import '../App.css';

const STORAGE_KEY = 'studyhub_progress_v1';

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadProgressFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function saveProgressToStorage(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (_) {
    // ignore
  }
}

const defaultProgress = {
  goalMinutesPerWeek: 300,
  sessionsCompleted: 0,
  totalMinutes: 0,
  streakDays: 0,
  lastStudyDate: null,
  logs: []
};

const Progress = () => {
  const [progress, setProgress] = useState(defaultProgress);
  const [minutesInput, setMinutesInput] = useState('');
  const [goalInput, setGoalInput] = useState('');

  useEffect(() => {
    const fromStorage = loadProgressFromStorage();
    if (fromStorage) {
      setProgress(fromStorage);
      setGoalInput(String(fromStorage.goalMinutesPerWeek || 300));
    } else {
      setGoalInput(String(defaultProgress.goalMinutesPerWeek));
    }
  }, []);

  useEffect(() => {
    saveProgressToStorage(progress);
  }, [progress]);

  const weeklyMinutes = useMemo(() => {
    // Sum minutes for the last 7 days
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - 6); // include today + past 6 days
    return (progress.logs || []).reduce((sum, log) => {
      const when = new Date(log.date);
      return when >= cutoff ? sum + (log.minutes || 0) : sum;
    }, 0);
  }, [progress.logs]);

  const weeklyPercent = Math.min(
    100,
    Math.round(((weeklyMinutes || 0) / Math.max(1, progress.goalMinutesPerWeek || 0)) * 100)
  );

  function updateStreak(previousDateISO) {
    const today = getTodayISO();
    if (!previousDateISO) {
      return { streakDays: 1, lastStudyDate: today };
    }
    const prev = new Date(previousDateISO);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (previousDateISO === today) {
      return { streakDays: progress.streakDays, lastStudyDate: today };
    }
    if (previousDateISO === yISO) {
      return { streakDays: progress.streakDays + 1, lastStudyDate: today };
    }
    return { streakDays: 1, lastStudyDate: today };
  }

  const handleLogSession = (e) => {
    e.preventDefault();
    const minutes = parseInt(minutesInput, 10);
    if (Number.isNaN(minutes) || minutes <= 0) return;
    const today = new Date();
    const { streakDays, lastStudyDate } = updateStreak(progress.lastStudyDate);
    const next = {
      ...progress,
      sessionsCompleted: progress.sessionsCompleted + 1,
      totalMinutes: progress.totalMinutes + minutes,
      streakDays,
      lastStudyDate,
      logs: [
        { date: today.toISOString(), minutes },
        ...(progress.logs || [])
      ]
    };
    setProgress(next);
    setMinutesInput('');
  };

  const handleUpdateGoal = (e) => {
    e.preventDefault();
    const val = parseInt(goalInput, 10);
    if (Number.isNaN(val) || val <= 0) return;
    setProgress({ ...progress, goalMinutesPerWeek: val });
  };

  return (
    <div className="dashboard">
      <h1>Your Progress</h1>
      <p>Track study time, maintain streaks, and hit your weekly goal.</p>

      <div className="dashboard-content" style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 320px' }}>
          <h2>Overview</h2>
          <ul>
            <li>Sessions completed: {progress.sessionsCompleted}</li>
            <li>Total minutes: {progress.totalMinutes}</li>
            <li>Weekly goal: {progress.goalMinutesPerWeek} min</li>
            <li>Minutes this week: {weeklyMinutes}</li>
            <li>Streak: {progress.streakDays} day(s)</li>
          </ul>

          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Weekly goal progress</span>
              <span>{weeklyPercent}%</span>
            </div>
            <div style={{ height: 10, background: '#eee', borderRadius: 6, overflow: 'hidden', marginTop: 6 }}>
              <div style={{ width: `${weeklyPercent}%`, height: '100%', background: '#0d6efd' }} />
            </div>
          </div>
        </div>

        <div style={{ flex: '1 1 320px' }}>
          <h2>Log Study Session</h2>
          <form onSubmit={handleLogSession}>
            <input
              type="number"
              min="1"
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
              placeholder="Minutes studied"
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="submit" className="primary-btn">Log</button>
            </div>
          </form>

          <h3 style={{ marginTop: '1.5rem' }}>Weekly Goal</h3>
          <form onSubmit={handleUpdateGoal}>
            <input
              type="number"
              min="1"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="Minutes per week"
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="submit" className="primary-btn">Update Goal</button>
            </div>
          </form>
        </div>

        <div style={{ flex: '1 1 320px' }}>
          <h2>Recent Activity</h2>
          <ul>
            {(progress.logs || []).length === 0 ? (
              <li>No study sessions logged yet.</li>
            ) : (
              (progress.logs || []).slice(0, 8).map((l, idx) => (
                <li key={idx}>{new Date(l.date).toLocaleString()} — {l.minutes} min</li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Progress;



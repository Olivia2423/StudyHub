import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import '../App.css';

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function loadProgressFromAPI(currentUser) {
  try {
    if (!currentUser) return null;
    
    const response = await fetch('http://localhost:3001/api/progress/', {
      headers: {
        Authorization: `Bearer ${await currentUser.getIdToken()}`,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch progress: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error loading progress from API:', error);
    return null;
  }
}

async function saveProgressToAPI(progress, currentUser) {
  try {
    if (!currentUser) return false;
    
    const response = await fetch('http://localhost:3001/api/progress/', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await currentUser.getIdToken()}`,
      },
      body: JSON.stringify(progress),
    });
    
    return response.ok;
  } catch (error) {
    console.error('Error saving progress to API:', error);
    return false;
  }
}

async function logSessionToAPI(minutes, currentUser) {
  try {
    if (!currentUser) return false;
    
    const response = await fetch('http://localhost:3001/api/progress/log-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await currentUser.getIdToken()}`,
      },
      body: JSON.stringify({ minutes }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to log session: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error logging session to API:', error);
    return null;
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
  const { currentUser } = useAuth();
  const [progress, setProgress] = useState(defaultProgress);
  const [minutesInput, setMinutesInput] = useState('');
  const [goalInput, setGoalInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProgress = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }
      
      const fromAPI = await loadProgressFromAPI(currentUser);
      if (fromAPI) {
        setProgress(fromAPI);
        setGoalInput(String(fromAPI.goalMinutesPerWeek || 300));
      } else {
        setGoalInput(String(defaultProgress.goalMinutesPerWeek));
      }
      setLoading(false);
    };

    loadProgress();
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && progress !== defaultProgress) {
      saveProgressToAPI(progress, currentUser);
    }
  }, [progress, currentUser]);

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

  const handleLogSession = async (e) => {
    e.preventDefault();
    const minutes = parseInt(minutesInput, 10);
    if (Number.isNaN(minutes) || minutes <= 0) return;
    
    if (!currentUser) {
      alert('Please log in to track your progress');
      return;
    }

    const updatedProgress = await logSessionToAPI(minutes, currentUser);
    if (updatedProgress) {
      setProgress(updatedProgress);
      setMinutesInput('');
    } else {
      alert('Failed to log session. Please try again.');
    }
  };

  const handleUpdateGoal = async (e) => {
    e.preventDefault();
    const val = parseInt(goalInput, 10);
    if (Number.isNaN(val) || val <= 0) return;
    
    if (!currentUser) {
      alert('Please log in to update your goal');
      return;
    }

    const updatedProgress = { ...progress, goalMinutesPerWeek: val };
    const success = await saveProgressToAPI(updatedProgress, currentUser);
    
    if (success) {
      setProgress(updatedProgress);
    } else {
      alert('Failed to update goal. Please try again.');
    }
  };

  return (
    <div className="dashboard">
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Loading your progress...</p>
        </div>
      ) : (
        <>
          {/* Hero */}
          <div className="dash-hero">
            <div>
              <h2>Your Progress</h2>
              <p>Track your momentum and hit your weekly study goals.</p>
            </div>
          </div>

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="label">Sessions Completed</div>
          <div className="value">{progress.sessionsCompleted}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Minutes</div>
          <div className="value">{progress.totalMinutes}</div>
        </div>
        <div className="stat-card">
          <div className="label">Current Streak</div>
          <div className="value">{progress.streakDays} day{progress.streakDays === 1 ? '' : 's'}</div>
        </div>
      </div>

      {/* Goal meter */}
      <div className="features-section" style={{ paddingTop: 0 }}>
        <div className="feature-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>Weekly Goal Progress</strong>
            <span className="muted">{weeklyMinutes}/{progress.goalMinutesPerWeek} min • {weeklyPercent}%</span>
          </div>
          <div className="meter-track">
            <div className="meter-fill" style={{ width: `${weeklyPercent}%` }} />
          </div>
        </div>
      </div>

      {/* Forms and activity */}
      <div className="dashboard-content" style={{ flexWrap: 'wrap' }}>
        <div className="create-group" style={{ flex: '1 1 340px' }}>
          <h2>Log Study Session</h2>
          <form onSubmit={handleLogSession}>
            <input
              type="number"
              min="1"
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
              placeholder="Minutes studied"
              className="input-field"
            />
            <div className="form-actions">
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
              className="input-field"
            />
            <div className="form-actions">
              <button type="submit" className="primary-btn">Update Goal</button>
            </div>
          </form>
        </div>

        <div className="group-list" style={{ flex: '1 1 340px' }}>
          <h2>Recent Activity</h2>
          <ul>
            {(progress.logs || []).length === 0 ? (
              <li className="muted">No study sessions logged yet.</li>
            ) : (
              (progress.logs || []).slice(0, 8).map((l, idx) => (
                <li key={idx}>{new Date(l.date).toLocaleString()} — {l.minutes} min</li>
              ))
            )}
          </ul>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default Progress;



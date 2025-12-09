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
    
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
    const response = await fetch(`${apiUrl}/progress/`, {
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
    
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
    const response = await fetch(`${apiUrl}/progress/`, {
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
    
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
    const response = await fetch(`${apiUrl}/progress/log-session`, {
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
  const [rating, setRating] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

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
      
      // Load rating
      try {
        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
        const ratingRes = await fetch(`${apiUrl}/progress/rating`, {
          headers: {
            Authorization: `Bearer ${await currentUser.getIdToken()}`,
          },
        });
        if (ratingRes.ok) {
          const ratingData = await ratingRes.json();
          setRating(ratingData);
        }
      } catch (error) {
        console.error('Error loading rating:', error);
      }
      
      // Load leaderboard
      try {
        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
        const lbRes = await fetch(`${apiUrl}/progress/leaderboard?limit=10`, {
          headers: {
            Authorization: `Bearer ${await currentUser.getIdToken()}`,
          },
        });
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          setLeaderboard(lbData.leaderboard || []);
        }
      } catch (error) {
        console.error('Error loading leaderboard:', error);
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
      
      // Reload rating and leaderboard after logging session
      try {
        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
        const ratingRes = await fetch(`${apiUrl}/progress/rating`, {
          headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
        });
        if (ratingRes.ok) setRating(await ratingRes.json());
        
        const lbRes = await fetch(`${apiUrl}/progress/leaderboard?limit=10`, {
          headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
        });
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          setLeaderboard(lbData.leaderboard || []);
        }
      } catch (err) {
        console.error('Error refreshing rating/leaderboard:', err);
      }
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
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <div className="label" style={{ color: 'rgba(255,255,255,0.9)' }}>Progress Rating</div>
          <div className="value">{rating ? `${rating.rating}/100` : '—'}</div>
          <div style={{ fontSize: '0.85rem', marginTop: '4px', fontWeight: 500 }}>
            {rating ? `${rating.level}` : 'Loading...'}
          </div>
        </div>
      </div>

      {/* Rating meter and message */}
      {rating && (
        <div className="features-section" style={{ paddingTop: 0 }}>
          <div className="feature-card" style={{ padding: 20, background: '#f8f9fa', border: '2px solid #e9ecef' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong style={{ fontSize: '1.1rem' }}>Your Rating Progress</strong>
              <span style={{ fontSize: '1.1rem', fontWeight: 600, color: '#667eea' }}>{rating.rating}/100</span>
            </div>
            <div className="meter-track" style={{ height: 12, marginBottom: 10 }}>
              <div className="meter-fill" style={{ width: `${rating.rating}%`, background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)' }} />
            </div>
            <p style={{ margin: 0, fontSize: '0.95rem', color: '#666' }}>{rating.message}</p>
          </div>
        </div>
      )}

      {/* How Rating Works - Info Section */}
      <div className="features-section" style={{ paddingTop: 0 }}>
        <div className="feature-card" style={{ padding: 20, background: '#fff9e6', border: '2px solid #ffd966' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#d97706' }}>📊 How Your Rating is Calculated</h3>
          <p style={{ marginBottom: '1rem', color: '#666' }}>Your rating (0-100) is based on four key factors:</p>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'start', gap: '10px' }}>
              <span style={{ fontWeight: 700, color: '#667eea', minWidth: '40px' }}>40%</span>
              <div>
                <strong>Study Streak</strong> - Consistency is key! Study every day to build your streak.
                <div className="muted" style={{ fontSize: '0.85rem' }}>20+ consecutive days = max points</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'start', gap: '10px' }}>
              <span style={{ fontWeight: 700, color: '#667eea', minWidth: '40px' }}>30%</span>
              <div>
                <strong>Total Study Time</strong> - Your overall dedication matters.
                <div className="muted" style={{ fontSize: '0.85rem' }}>3,000+ total minutes = max points</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'start', gap: '10px' }}>
              <span style={{ fontWeight: 700, color: '#667eea', minWidth: '40px' }}>20%</span>
              <div>
                <strong>Sessions Completed</strong> - Regular engagement boosts your score.
                <div className="muted" style={{ fontSize: '0.85rem' }}>50+ sessions = max points</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'start', gap: '10px' }}>
              <span style={{ fontWeight: 700, color: '#667eea', minWidth: '40px' }}>10%</span>
              <div>
                <strong>Weekly Goal Achievement</strong> - Meet your weekly target!
                <div className="muted" style={{ fontSize: '0.85rem' }}>100% of your goal = max points</div>
              </div>
            </div>
          </div>
          <div style={{ marginTop: '1rem', padding: '12px', background: 'white', borderRadius: '6px', border: '1px solid #ffd966' }}>
            <strong style={{ color: '#d97706' }}>🏆 Ranking Levels:</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px', fontSize: '0.9rem' }}>
              <span>0-19: Beginner</span> • 
              <span>20-39: Novice</span> • 
              <span>40-59: Intermediate</span> • 
              <span>60-79: Advanced</span> • 
              <span style={{ fontWeight: 600, color: '#d97706' }}>80-100: Expert 🔥</span>
            </div>
          </div>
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

      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <div className="features-section" style={{ marginTop: '2rem' }}>
          <div className="feature-card" style={{ padding: 20 }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>🏆 Global Leaderboard</h2>
            <p className="muted" style={{ marginBottom: '1rem' }}>Top performers based on overall rating</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e9ecef' }}>
                    <th style={{ padding: '10px', textAlign: 'left', fontWeight: 600 }}>Rank</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontWeight: 600 }}>User</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>Rating</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>Streak</th>
                    <th style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>Sessions</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((user, idx) => {
                    const isCurrentUser = user.userId === currentUser?.uid;
                    return (
                      <tr 
                        key={user.userId} 
                        style={{ 
                          borderBottom: '1px solid #f1f3f5',
                          background: isCurrentUser ? '#e3f2fd' : 'transparent',
                          fontWeight: isCurrentUser ? 600 : 400
                        }}
                      >
                        <td style={{ padding: '10px' }}>
                          {idx === 0 && '🥇'}
                          {idx === 1 && '🥈'}
                          {idx === 2 && '🥉'}
                          {idx > 2 && `#${user.rank}`}
                        </td>
                        <td style={{ padding: '10px' }}>
                          {isCurrentUser ? 'You' : `User ${user.userId ? user.userId.substring(0, 8) : 'Unknown'}...`}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right', color: '#667eea', fontWeight: 600 }}>
                          {user.rating}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>
                          {user.streakDays} {user.streakDays === 1 ? 'day' : 'days'}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>
                          {user.sessionsCompleted}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default Progress;



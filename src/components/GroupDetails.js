import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../config/axios';

const GroupDetails = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // edit mode
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    courseName: '',
    description: '',
    maxParticipants: 10,
    studyTimePeriod: 'Flexible',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const { data } = await api.get(`/study-groups/${groupId}`);
      setGroup(data);
      setForm({
        name: data?.name || '',
        courseName: data?.courseName || '',
        description: data?.description || '',
        maxParticipants: data?.maxParticipants ?? 10,
        studyTimePeriod: data?.studyTimePeriod || 'Flexible',
      });
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to load group');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [groupId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/study-groups/${groupId}`, {
        name: form.name,
        courseName: form.courseName,
        description: form.description,
        maxParticipants: Number(form.maxParticipants),
        studyTimePeriod: form.studyTimePeriod,
      });
      setGroup(data);
      setEditing(false);
    } catch (e) {
      alert(e?.response?.data?.error || 'Failed to update group');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dash-hero"><p>Loading…</p></div>
      </div>
    );
  }
  if (err) {
    return (
      <div className="dashboard">
        <div className="dash-hero"><p style={{ color: '#fecaca' }}>{err}</p></div>
        <div className="group-card" style={{ marginTop: 16, padding: 16 }}>
          <button className="primary-btn btn-sm" onClick={() => navigate(-1)}>Back</button>
        </div>
      </div>
    );
  }
  if (!group) return null;

  return (
    <div className="dashboard">
      {/* Hero */}
      <div className="dash-hero">
        <div>
          <h2 style={{ marginBottom: 6 }}>{group.name}</h2>
          <p>All details for this study group.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="primary-btn btn-sm" onClick={() => navigate(`/discussion/${group._id}`)}>
            Go to Discussion
          </button>
          {!editing ? (
            <button className="primary-btn btn-sm" onClick={() => setEditing(true)}>
              Edit
            </button>
          ) : (
            <>
              <button className="primary-btn btn-sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button className="cancel-btn btn-sm" onClick={() => { setEditing(false); load(); }}>
                Cancel
              </button>
            </>
          )}
          <button className="primary-btn btn-sm" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="groups-grid">
        <div className="group-card" style={{ gridColumn: '1 / -1' }}>
          {!editing ? (
            <>
              <div className="muted" style={{ marginBottom: 8 }}>
                Course: <strong>{group.courseName || '—'}</strong>
                &nbsp;•&nbsp; Members: <strong>{group.members?.length || 0}/{group.maxParticipants ?? '-'}</strong>
                &nbsp;•&nbsp; Study time: {group.studyTimePeriod || 'Flexible'}
              </div>

              <div className="muted" style={{ marginBottom: 12 }}>
                Owner: <strong>{group?.creator?.name || 'Unknown'}</strong>
                {group?.creator?.email ? <> ({group.creator.email})</> : null}
              </div>

              <div style={{ marginBottom: 16 }}>
                <h4 style={{ margin: '4px 0' }}>Description</h4>
                <div className="muted">
                  {group.description?.trim() ? group.description : 'No description provided.'}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '4px 0' }}>Members</h4>
                {(group.members || []).length === 0 ? (
                  <div className="muted">No members yet.</div>
                ) : (
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {group.members.map(m => (
                      <li key={m._id} style={{ padding: '8px 0', borderTop: '1px solid var(--border-color)' }}>
                        <strong>{m.name}</strong> <span className="muted">— {m.email}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Edit form */}
              <div className="muted" style={{ marginBottom: 12 }}>
                Editing group settings
              </div>

              <label className="muted">Group Name</label>
              <input
                className="input-field"
                value={form.name}
                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Group name"
              />

              <label className="muted">Course Name</label>
              <input
                className="input-field"
                value={form.courseName}
                onChange={(e) => setForm(f => ({ ...f, courseName: e.target.value }))}
                placeholder="Course name"
              />

              <label className="muted">Description</label>
              <textarea
                className="input-field"
                rows={4}
                value={form.description}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="What is this group about?"
              />

              <label className="muted">Max Participants</label>
              <input
                type="number"
                min="1"
                className="input-field"
                value={form.maxParticipants}
                onChange={(e) => setForm(f => ({ ...f, maxParticipants: e.target.value }))}
                placeholder="Max participants"
              />

              <label className="muted">Study Time</label>
              <select
                className="input-field"
                value={form.studyTimePeriod}
                onChange={(e) => setForm(f => ({ ...f, studyTimePeriod: e.target.value }))}
              >
                <option>Flexible</option>
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupDetails;

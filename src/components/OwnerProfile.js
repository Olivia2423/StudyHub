import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../config/axios';

const OwnerProfile = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [confirm, setConfirm] = useState(null); // {type: 'remove'|'delete', group, member?}

  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const { data } = await api.get('/study-groups?owner=me');
      setGroups(data || []);
    } catch (e) {
      setErr(e?.response?.data?.error || 'Failed to load owner groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // --- Derived stats ---
  const stats = useMemo(() => {
    const total = groups.length;
    const memberCounts = groups.map(g => (g.members?.length || 0));
    const membersTotal = memberCounts.reduce((a, b) => a + b, 0);
    const largest = Math.max(0, ...memberCounts);
    const avg = total ? Math.round((membersTotal / total) * 10) / 10 : 0;
    return { total, membersTotal, avg, largest };
  }, [groups]);

  // --- Search + sort client-side ---
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let arr = groups.filter(g =>
      !q ||
      g.name?.toLowerCase().includes(q) ||
      g.courseName?.toLowerCase().includes(q) ||
      g.creator?.name?.toLowerCase().includes(q)
    );
    switch (sortBy) {
      case 'name-asc':   arr.sort((a,b)=>a.name.localeCompare(b.name)); break;
      case 'name-desc':  arr.sort((a,b)=>b.name.localeCompare(a.name)); break;
      case 'members-desc': arr.sort((a,b)=>(b.members?.length||0)-(a.members?.length||0)); break;
      case 'members-asc':  arr.sort((a,b)=>(a.members?.length||0)-(b.members?.length||0)); break;
      default: break;
    }
    return arr;
  }, [groups, query, sortBy]);

  // --- Actions ---
  const askRemoveMember = (group, member) => setConfirm({ type: 'remove', group, member });
  const askDeleteGroup = (group) => setConfirm({ type: 'delete', group });

  const doRemoveMember = async () => {
    const { group, member } = confirm || {};
    try {
      const { data } = await api.delete(`/study-groups/${group._id}/members/${member._id}`);
      setGroups(prev => prev.map(g => (g._id === data._id ? data : g)));
      setConfirm(null);
    } catch (e) {
      alert(e?.response?.data?.error || 'Failed to remove member');
    }
  };

  const doDeleteGroup = async () => {
    const { group } = confirm || {};
    try {
      await api.delete(`/study-groups/${group._id}`);
      setGroups(prev => prev.filter(g => g._id !== group._id));
      setConfirm(null);
    } catch (e) {
      alert(e?.response?.data?.error || 'Failed to delete group');
    }
  };

  const copyLink = async (groupId) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/discussion/${groupId}`);
      // optional toast could be added later
    } catch {
      alert('Could not copy link');
    }
  };

  if (loading) {
    return (
      <div className="owner-wrap">
        <div className="dash-hero"><p>Loading…</p></div>
        <div className="groups-grid">
          <div className="group-card skeleton" style={{height: 140}}></div>
          <div className="group-card skeleton" style={{height: 140}}></div>
          <div className="group-card skeleton" style={{height: 140}}></div>
        </div>
      </div>
    );
  }
  if (err) {
    return (
      <div className="owner-wrap">
        <div className="dash-hero"><p style={{color:'#fecaca'}}>{err}</p></div>
      </div>
    );
  }

  return (
    <div className="owner-wrap">
      {/* HERO */}
      <div className="dash-hero">
        <div>
          <h2 style={{marginBottom: 6}}>Your Groups</h2>
          <p>Manage membership, access discussions, and control group settings.</p>
        </div>
      </div>

      {/* STATS */}
      <div className="stats-row" style={{marginTop: 8}}>
        <div className="stat-card">
          <div className="label">Total Groups</div>
          <div className="value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <div className="label">Total Members</div>
          <div className="value">{stats.membersTotal}</div>
        </div>
        <div className="stat-card">
          <div className="label">Avg Members / Group</div>
          <div className="value">{stats.avg}</div>
        </div>
        <div className="stat-card">
          <div className="label">Largest Group</div>
          <div className="value">{stats.largest}</div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="filters-bar">
        <input
          value={query}
          onChange={(e)=>setQuery(e.target.value)}
          placeholder="Search by group, course, or owner…"
          aria-label="Search groups"
        />
        <select value={sortBy} onChange={(e)=>setSortBy(e.target.value)} aria-label="Sort groups">
          <option value="name-asc">Name A → Z</option>
          <option value="name-desc">Name Z → A</option>
          <option value="members-desc">Members: High → Low</option>
          <option value="members-asc">Members: Low → High</option>
        </select>
      </div>

      {/* GRID */}
      <div className="groups-grid">
        {filtered.length === 0 ? (
          <div className="group-card" style={{gridColumn:'1 / -1', textAlign:'center', padding: '28px'}}>
            <div className="muted">No groups match your filters.</div>
          </div>
        ) : filtered.map(g => (
          <div key={g._id} className="group-card">
            <h3 className="title" style={{marginBottom: 6}}>{g.name}</h3>
            <div className="muted" style={{marginBottom: 8}}>
              Course: <strong>{g.courseName || '—'}</strong>
              &nbsp;•&nbsp; Members: <strong>{g.members?.length || 0}</strong>
              &nbsp;•&nbsp; Study time: {g.studyTimePeriod || 'Flexible'}
            </div>
            <div className="muted" style={{marginBottom: 10}}>
              <span className="owner-pill">Owner: <strong>{g.creator?.name}</strong> ({g.creator?.email})</span>
            </div>

            {/* ACTIONS */}
            <div className="actions" style={{flexWrap:'wrap'}}>
              <button className="primary-btn btn-sm" onClick={()=>navigate(`/discussion/${g._id}`)}>
                Go to Discussion
              </button>
              <button className="primary-btn btn-sm" onClick={()=>copyLink(g._id)}>
                Copy Discussion Link
              </button>
              <button className="cancel-btn btn-sm" onClick={()=>askDeleteGroup(g)}>
                Delete Group
              </button>
            </div>

            {/* MEMBERS */}
            <div className="members-title">Members</div>
            <ul className="members-list">
              {(g.members || []).length === 0 && (
                <li className="member-row">
                  <span className="muted">No members yet.</span>
                </li>
              )}
              {(g.members || []).map(m => (
                <li key={m._id} className="member-row">
                  <div className="member-main">
                    <span className="member-name">{m.name}</span>
                    <span className="muted">— {m.email}</span>
                  </div>
                  <button
                    className="cancel-btn btn-sm"
                    onClick={()=>askRemoveMember(g, m)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* CONFIRM MODAL */}
      {confirm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            {confirm.type === 'remove' ? (
              <>
                <h4 style={{marginTop:0}}>Remove member?</h4>
                <p className="muted" style={{marginBottom:16}}>
                  This will remove <strong>{confirm.member?.name}</strong> from <strong>{confirm.group?.name}</strong>.
                </p>
                <div style={{display:'flex', gap:8, justifyContent:'flex-end'}}>
                  <button className="primary-btn btn-sm" onClick={()=>setConfirm(null)}>Cancel</button>
                  <button className="cancel-btn btn-sm" onClick={doRemoveMember}>Remove</button>
                </div>
              </>
            ) : (
              <>
                <h4 style={{marginTop:0}}>Delete group?</h4>
                <p className="muted" style={{marginBottom:16}}>
                  You’re about to permanently delete <strong>{confirm.group?.name}</strong>. This cannot be undone.
                </p>
                <div style={{display:'flex', gap:8, justifyContent:'flex-end'}}>
                  <button className="primary-btn btn-sm" onClick={()=>setConfirm(null)}>Cancel</button>
                  <button className="cancel-btn btn-sm" onClick={doDeleteGroup}>Delete</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerProfile;

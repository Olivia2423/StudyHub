// src/components/CalendarPage.js

import React, { useEffect, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import api from '../config/axios';

const CalendarPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null); // 👈 clicked event

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setLoading(true);
    setErr('');
    try {
      // GET /api/study-groups  (your backend returns groups for current user)
      const { data: groups } = await api.get('/study-groups');

      const allEvents = [];

      (groups || []).forEach((group) => {
        const course = group.courseName || group.course || 'Course';
        const sessions = group.sessions || [];

        sessions.forEach((session) => {
          if (!session.dateTime) return;

          allEvents.push({
            id: session._id || `${group._id}-${session.title}-${session.dateTime}`,
            title: `${session.title} (${course})`,
            start: session.dateTime,
            extendedProps: {
              groupName: group.name,
              courseName: course,
              location: session.location || '',
              description: session.description || '',
            },
            backgroundColor: stringToColor(course),
          });
        });
      });

      setEvents(allEvents);
    } catch (e) {
      console.error(e);
      setErr(e?.response?.data?.error || 'Failed to load sessions for calendar');
    } finally {
      setLoading(false);
    }
  };

  // 👇 Called when user clicks an event on the calendar
  const handleEventClick = (clickInfo) => {
    const { event } = clickInfo;
    const { groupName, courseName, location, description } = event.extendedProps;

    setSelectedEvent({
      title: event.title,
      start: event.start,
      groupName,
      courseName,
      location,
      description,
    });
  };

  const formatDateTime = (date) => {
    if (!date) return '';
    return date.toLocaleString(); // local date & time
  };

  return (
    <div className="dashboard">
      <div className="dash-hero">
        <div>
          <h2 style={{ marginBottom: 6 }}>Study Calendar</h2>
          <p>View all your study sessions in one place.</p>
        </div>
      </div>

      <div className="group-card" style={{ padding: 16, marginTop: 16 }}>
        {err && (
          <p style={{ color: '#fecaca', marginBottom: 8 }}>
            {err}
          </p>
        )}
        {loading && <p>Loading calendar…</p>}

        {!loading && (
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek',
            }}
            events={events}
            height="auto"
            eventClick={handleEventClick}   // 👈 make events clickable
          />
        )}
      </div>

      {/* Details panel for clicked event */}
      {selectedEvent && (
        <div className="group-card" style={{ padding: 16, marginTop: 16 }}>
          <h3 style={{ marginBottom: 4 }}>{selectedEvent.title}</h3>
          <p className="muted" style={{ marginBottom: 8 }}>
            <strong>Group:</strong> {selectedEvent.groupName || '—'}<br />
            <strong>Course:</strong> {selectedEvent.courseName || '—'}<br />
            <strong>Date &amp; Time:</strong> {formatDateTime(selectedEvent.start)}
          </p>

          {selectedEvent.location && (
            <p className="muted">
              <strong>Location:</strong> {selectedEvent.location}
            </p>
          )}

          {selectedEvent.description && (
            <p className="muted" style={{ marginTop: 8 }}>
              <strong>Description:</strong> {selectedEvent.description}
            </p>
          )}

          <button
            className="cancel-btn btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => setSelectedEvent(null)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
};

// deterministic color from string (course name)
function stringToColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return '#' + '000000'.substring(0, 6 - c.length) + c;
}

export default CalendarPage;

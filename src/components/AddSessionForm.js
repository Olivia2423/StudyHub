import React, { useState } from "react";
import api from "../config/axios";

export default function AddSessionForm({ groupId, onCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    dateTime: "",
    location: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.dateTime) {
      setError("Title and date/time are required.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(
        `/study-groups/${groupId}/sessions`,
        form
      );
      onCreated(data); // refresh parent
      setForm({
        title: "",
        description: "",
        dateTime: "",
        location: "",
      });
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to add session.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="session-form">
      {error && <p style={{ color: "#ff6b6b" }}>{error}</p>}

      <label>Title</label>
      <input
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />

      <label>Description</label>
      <textarea
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />

      <label>Date & Time</label>
      <input
        type="datetime-local"
        value={form.dateTime}
        onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
      />

      <label>Location</label>
      <input
        value={form.location}
        onChange={(e) => setForm({ ...form, location: e.target.value })}
      />

      <button type="submit" disabled={submitting}>
        {submitting ? "Adding…" : "Add Session"}
      </button>
    </form>
  );
}

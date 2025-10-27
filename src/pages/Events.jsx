import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

export default function Events() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    fetchEvents();
  }, []);

  async function fetchEvents() {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("events")
      .select(
        "id, title, description, location, starts_at, ends_at, created_by"
      )
      .gte("starts_at", now)
      .order("starts_at", { ascending: true });
    if (error) return console.error("fetchEvents error", error);
    setEvents(data);
  }

  return (
    <div>
      <h3>Upcoming Events</h3>
      {events.length === 0 && <div>No upcoming events</div>}
      {events.map((ev) => (
        <div
          key={ev.id}
          style={{ border: "1px solid #eee", padding: 12, marginBottom: 10 }}
        >
          <div style={{ fontWeight: 700 }}>{ev.title}</div>
          <div style={{ fontSize: 12, color: "#555" }}>
            {new Date(ev.starts_at).toLocaleString()} • {ev.location}
          </div>
          <div style={{ marginTop: 8 }}>{ev.description}</div>
        </div>
      ))}
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import useUser from "../hooks/useUser";
import { useNavigate } from "react-router-dom";
import { getOrCreateThread } from "../utils/chatHelpers";

export default function People() {
  const { user } = useUser();
  const [people, setPeople] = useState([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPeople();
  }, [user]);

  async function fetchPeople() {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, batch, department, bio, avatar_url")
      .neq("id", user.id)
      .order("full_name", { ascending: true });
    setLoading(false);
    if (error) return console.error("fetchPeople error", error);
    setPeople(data);
  }

  async function onChatClick(personId) {
    if (!user) return alert("Login first");
    try {
      const threadId = await getOrCreateThread(user.id, personId);
      navigate(`/chat/${threadId}`);
    } catch (e) {
      console.error("start chat failed", e);
      alert("Could not start chat. Check console.");
    }
  }

  return (
    <div>
      <h3>People</h3>
      {loading && <div>Loading...</div>}
      {people.map((p) => (
        <div
          key={p.id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: 10,
            border: "1px solid #eee",
            marginBottom: 8,
          }}
        >
          <div>
            <div style={{ fontWeight: 600 }}>{p.full_name || "No name"}</div>
            <div style={{ fontSize: 12, color: "#666" }}>
              {p.batch ? `${p.batch} • ` : ""}
              {p.department || ""}
            </div>
            <div style={{ fontSize: 13, marginTop: 6 }}>{p.bio || ""}</div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              alignItems: "flex-end",
            }}
          >
            <button onClick={() => onChatClick(p.id)}>Chat</button>
          </div>
        </div>
      ))}
    </div>
  );
}

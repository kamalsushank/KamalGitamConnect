import React, { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import useUser from "../hooks/useUser";

export default function Chat() {
  const { threadId } = useParams();
  const { user } = useUser();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!threadId) return;
    fetchMessages();

    // subscribe to new messages for this thread
    const channel = supabase
      .channel(`thread:${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }
      )
      .subscribe();

    return () => {
      const sub = channel?.subscription ?? channel;
      sub?.unsubscribe?.();
    };
  }, [threadId]);

  async function fetchMessages() {
    const { data, error } = await supabase
      .from("messages")
      .select("id, author_id, content, created_at")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true });
    if (error) return console.error("fetchMessages error", error);
    setMessages(data);
    bottomRef.current?.scrollIntoView();
  }

  async function sendMessage(e) {
    e?.preventDefault();
    if (!text.trim()) return;
    if (!user) return alert("Login first");
    const { error } = await supabase.from("messages").insert({
      thread_id: threadId,
      author_id: user.id,
      content: text.trim(),
    });
    if (error) return console.error("sendMessage error", error);
    setText("");
    // new message will be appended by realtime subscription
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "70vh",
        border: "1px solid #eee",
      }}
    >
      <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              marginBottom: 8,
              textAlign: m.author_id === user?.id ? "right" : "left",
            }}
          >
            <div
              style={{
                display: "inline-block",
                background: m.author_id === user?.id ? "#d0f0c0" : "#f0f0f0",
                padding: 8,
                borderRadius: 8,
                maxWidth: "70%",
              }}
            >
              <div style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>
              <div style={{ fontSize: 10, color: "#666", marginTop: 6 }}>
                {new Date(m.created_at).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={sendMessage}
        style={{ display: "flex", padding: 8, borderTop: "1px solid #eee" }}
      >
        <input
          style={{ flex: 1, padding: 8 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit" style={{ marginLeft: 8 }}>
          Send
        </button>
      </form>
    </div>
  );
}

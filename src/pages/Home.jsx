// src/pages/Home.jsx
import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../supabaseClient";
import useUser from "../hooks/useUser";
import { useNavigate } from "react-router-dom";
import { getOrCreateThread } from "../utils/chatHelpers";

function PostCard({ post, currentUserId, onMessage }) {
  return (
    <div
      style={{
        border: "1px solid #e6e6e6",
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        background: "#fff",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* simple avatar placeholder */}
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            background: "#ddd",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
          }}
        >
          {post.profiles?.full_name
            ? post.profiles.full_name
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")
            : "U"}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700 }}>
            {post.profiles?.full_name || "Unknown"}
          </div>
          <div style={{ fontSize: 12, color: "#666" }}>
            {new Date(post.created_at).toLocaleString()}
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#666" }}>
          {post.author_id === currentUserId ? "You" : ""}
        </div>
      </div>

      <div style={{ marginTop: 10, whiteSpace: "pre-wrap" }}>
        {post.content}
      </div>

      {post.image_url && (
        <div style={{ marginTop: 10 }}>
          <img
            src={post.image_url}
            alt=""
            style={{ maxWidth: "100%", borderRadius: 6 }}
          />
        </div>
      )}

      {/* Message button area */}
      <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
        {post.author_id !== currentUserId && (
          <button onClick={() => onMessage(post.author_id)}>Message</button>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useUser();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const navigate = useNavigate();
  const [msgLoading, setMsgLoading] = useState(false);

  useEffect(() => {
    fetchPosts();
    const channel = supabase
      .channel("public:posts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        async (payload) => {
          const newRow = payload.new;
          const { data: prof } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", newRow.author_id)
            .single();
          const postWithProfile = { ...newRow, profiles: prof ?? null };
          setPosts((prev) => [postWithProfile, ...prev]);
          bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }
      )
      .subscribe();

    return () => {
      const sub = channel?.subscription ?? channel;
      sub?.unsubscribe?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchPosts() {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("posts")
        .select(
          "id, author_id, content, image_url, created_at, profiles(full_name, avatar_url)"
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.error("fetchPosts error", error);
        setError(error.message || "Error fetching posts");
        setPosts([]);
      } else {
        setPosts(data || []);
      }
    } catch (err) {
      console.error("fetchPosts exception", err);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  // Handler to message author
  async function handleMessage(authorId) {
    if (!user) {
      // redirect to login if not signed in
      navigate("/auth");
      return;
    }
    if (authorId === user.id) {
      // shouldn't happen because button hidden, but guard anyway
      return alert("This is your post.");
    }

    try {
      setMsgLoading(true);
      // getOrCreateThread should return threadId (string)
      const threadId = await getOrCreateThread(user.id, authorId);
      if (!threadId) throw new Error("Could not create or find thread.");
      navigate(`/chat/${threadId}`);
    } catch (err) {
      console.error("start chat error", err);
      alert("Could not start chat. Check console.");
    } finally {
      setMsgLoading(false);
    }
  }

  return (
    <div>
      <h3 style={{ marginBottom: 12 }}>Feed</h3>

      {user && <CreateQuickPost onCreated={() => fetchPosts()} />}

      {loading && <div>Loading posts...</div>}
      {error && <div style={{ color: "red" }}>Error: {error}</div>}

      <div style={{ marginTop: 12 }}>
        {posts.length === 0 && !loading && <div>No posts yet.</div>}
        {posts.map((p) => (
          <PostCard
            key={p.id}
            post={p}
            currentUserId={user?.id}
            onMessage={handleMessage}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* optionally show a small indicator when messaging is being initiated */}
      {msgLoading && <div>Opening chat...</div>}
    </div>
  );
}

/* CreateQuickPost unchanged from your previous code */
function CreateQuickPost({ onCreated }) {
  const { user } = useUser();
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  async function uploadFile(file) {
    if (!file) return null;
    const ext = file.name.split(".").pop();
    const fname = `${Math.random().toString(36).slice(2)}.${ext}`;
    const { data, error } = await supabase.storage
      .from("public")
      .upload(fname, file);
    if (error) {
      console.error("upload error", error);
      return null;
    }
    const { publicUrl } = supabase.storage
      .from("public")
      .getPublicUrl(data.path);
    return publicUrl;
  }

  async function handleSubmit(e) {
    e?.preventDefault();
    if (!user) return alert("Please login to post");
    if (!content.trim() && !file)
      return alert("Write something or attach an image");
    setLoading(true);
    try {
      let image_url = null;
      if (file) image_url = await uploadFile(file);
      const { error } = await supabase
        .from("posts")
        .insert([{ author_id: user.id, content: content.trim(), image_url }]);
      if (error) throw error;
      setContent("");
      setFile(null);
      if (onCreated) onCreated();
    } catch (err) {
      console.error("create post error", err);
      alert("Could not create post: " + (err.message || err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginBottom: 16,
        border: "1px solid #eee",
        padding: 12,
        borderRadius: 8,
      }}
    >
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Share something..."
        style={{ width: "100%", minHeight: 60 }}
      />
      <div
        style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}
      >
        <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        <button type="submit" disabled={loading}>
          {loading ? "Posting..." : "Post"}
        </button>
      </div>
    </form>
  );
}

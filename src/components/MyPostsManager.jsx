// src/components/MyPostsManager.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import useUser from "../hooks/useUser";

export default function MyPostsManager({ profileId }) {
  // profileId = the profile whose posts to show; for "My Posts" pass current profile.id
  const { user } = useUser();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [editFile, setEditFile] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profileId) fetchPosts();
  }, [profileId]);

  async function fetchPosts() {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("id, author_id, content, image_url, created_at")
      .eq("author_id", profileId)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) return console.error("fetchPosts error", error);
    setPosts(data || []);
  }

  // reuse storage upload helper
  async function uploadFile(file) {
    if (!file) return null;
    const ext = file.name.split(".").pop();
    const name = `${Math.random().toString(36).slice(2)}.${ext}`;
    const { data, error } = await supabase.storage
      .from("public")
      .upload(name, file);
    if (error) {
      console.error("upload error", error);
      return null;
    }
    const { publicUrl } = supabase.storage
      .from("public")
      .getPublicUrl(data.path);
    return publicUrl;
  }

  function startEdit(post) {
    setEditingPostId(post.id);
    setEditContent(post.content || "");
    setEditFile(null);
  }

  function cancelEdit() {
    setEditingPostId(null);
    setEditContent("");
    setEditFile(null);
  }

  async function saveEdit(e) {
    e?.preventDefault();
    if (!editingPostId) return;
    if (!user) return alert("Login required");
    setBusy(true);
    try {
      let image_url = null;
      if (editFile) {
        image_url = await uploadFile(editFile);
      }
      const updates = { content: editContent };
      if (image_url !== null) updates.image_url = image_url;

      const { error } = await supabase
        .from("posts")
        .update(updates)
        .eq("id", editingPostId)
        .eq("author_id", user.id); // extra safety so only owner updates
      if (error) throw error;

      // refresh list
      await fetchPosts();
      cancelEdit();
    } catch (err) {
      console.error("saveEdit error", err);
      alert("Could not save post: " + (err.message || err));
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(postId) {
    if (!confirm("Delete this post? This cannot be undone.")) return;
    if (!user) return alert("Login required");
    setBusy(true);
    try {
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId)
        .eq("author_id", user.id); // only allow owner deletion
      if (error) throw error;
      // optimistic remove client-side
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      console.error("deletePost error", err);
      alert("Could not delete post: " + (err.message || err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h4>My Posts</h4>
      {loading && <div>Loading posts...</div>}
      {!loading && posts.length === 0 && <div>No posts yet.</div>}

      {posts.map((post) => (
        <div
          key={post.id}
          style={{ border: "1px solid #eee", padding: 10, marginBottom: 8 }}
        >
          {editingPostId === post.id ? (
            <form onSubmit={saveEdit}>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                style={{ width: "100%", minHeight: 80 }}
              />
              <div style={{ marginTop: 8 }}>
                <input
                  type="file"
                  onChange={(e) => setEditFile(e.target.files[0])}
                />
              </div>
              <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                <button disabled={busy} type="submit">
                  Save
                </button>
                <button disabled={busy} type="button" onClick={cancelEdit}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div style={{ fontSize: 12, color: "#666" }}>
                {new Date(post.created_at).toLocaleString()}
              </div>
              <div style={{ marginTop: 6, whiteSpace: "pre-wrap" }}>
                {post.content}
              </div>
              {post.image_url && (
                <img
                  src={post.image_url}
                  alt=""
                  style={{ maxWidth: "100%", marginTop: 8 }}
                />
              )}
              {/* show edit/delete only to owner */}
              {user?.id === post.author_id && (
                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                  <button onClick={() => startEdit(post)}>Edit</button>
                  <button onClick={() => deletePost(post.id)}>Delete</button>
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

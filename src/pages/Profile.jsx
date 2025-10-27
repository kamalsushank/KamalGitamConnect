import React, { useEffect, useState } from "react";
import useUser from "../hooks/useUser";
import { supabase } from "../supabaseClient";
import MyPostsManager from "../components/MyPostsManager";

export default function Profile() {
  const { user, profile, setProfile } = useUser();
  const [editing, setEditing] = useState(false);
  const [full_name, setFullName] = useState("");
  const [bio, setBio] = useState("");

  // When profile loads/changes, populate local form state
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setBio(profile.bio || "");
    }
  }, [profile]);

  async function save(e) {
    e.preventDefault();
    if (!user) return alert("Login first");

    const payload = {
      id: user.id,
      full_name,
      bio,
    };

    // upsert as an array (works well with Supabase)
    const { error } = await supabase.from("profiles").upsert([payload], {
      returning: "representation",
    });
    if (error) return alert(error.message);

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    setProfile(data);
    setEditing(false);
  }

  if (!user)
    return (
      <div>
        Please <a href="/auth">login</a>
      </div>
    );

  return (
    <div>
      <h3>Profile</h3>

      {!profile && <div>Loading profile...</div>}

      {profile && (
        <div>
          <p>
            <strong>Name:</strong> {profile.full_name}
          </p>
          <p>
            <strong>Bio:</strong> {profile.bio}
          </p>
          <p>
            <strong>Member since:</strong>{" "}
            {profile.created_at
              ? new Date(profile.created_at).toLocaleString()
              : "—"}
          </p>
        </div>
      )}

      {!editing ? (
        <button
          onClick={() => {
            // ensure profile exists before enabling edit
            if (!profile) return;
            setEditing(true);
            // local state already set by useEffect, but keep safe defaults
            setFullName(profile.full_name || "");
            setBio(profile.bio || "");
          }}
        >
          Edit
        </button>
      ) : (
        <form onSubmit={save}>
          <input
            value={full_name}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
          />
          <br />
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Bio"
          />
          <br />
          <button type="submit">Save</button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              // reset to profile values
              setFullName(profile?.full_name || "");
              setBio(profile?.bio || "");
            }}
          >
            Cancel
          </button>
        </form>
      )}

      {/* only render MyPostsManager once profile exists */}
      {profile ? <MyPostsManager profileId={profile.id} /> : null}
    </div>
  );
}

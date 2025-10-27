import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import { useNavigate } from "react-router-dom";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function signUp(e) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }
    // user created — create a profile row
    // NOTE: user id will be in data.user.id only after confirmation & sign in;
    // to create profile immediately we can use Supabase server-side trigger or require user to login after email confirmation.
    alert(
      "Sign-up initiated. Please check your email to confirm. After confirming, login to continue."
    );
    setLoading(false);
  }

  async function signIn(e) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (error) {
      alert(error.message);
      return;
    }
    // After sign in, ensure profile exists
    const user = data.user;
    if (user) {
      // try to create profile if doesn't exist
      const { error: pErr } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          full_name: name || null,
        },
        { returning: "minimal" }
      );
      if (pErr) console.warn("profile upsert error", pErr);
      navigate("/");
    }
  }

  return (
    <div style={{ maxWidth: 420 }}>
      <h3>Sign Up / Login</h3>
      <form onSubmit={signIn}>
        <label>Email</label>
        <br />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <br />
        <label>Password</label>
        <br />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <br />
        <label>Full name (optional)</label>
        <br />
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <br />
        <br />
        <button type="submit" disabled={loading}>
          Login
        </button>
        <button onClick={signUp} style={{ marginLeft: 8 }}>
          Sign Up
        </button>
      </form>
    </div>
  );
}

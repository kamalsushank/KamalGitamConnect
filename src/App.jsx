// src/App.jsx
import React from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Auth from "./pages/Auth";
import People from "./pages/People";
import Chat from "./pages/Chat";
import Events from "./pages/Events";
import "./index.css";
export default function App() {
  const location = useLocation();

  // palette (kept local to this file so no extra CSS required)
  const COLORS = {
    light: "#88E3E9",
    midLight: "#93B1B5",
    midDark: "#4F7C82",
    dark: "#082E33",
    pageBg: "#F5F9F9",
    cardBg: "#FFFFFF",
  };

  const containerStyle = {
    maxWidth: 980,
    margin: "0 auto",
    padding: 16,
    background: COLORS.pageBg,
    color: COLORS.dark,
    minHeight: "100vh",
    boxSizing: "border-box",
  };

  const headerStyle = {
    display: "flex",
    gap: 12,
    alignItems: "center",
    marginBottom: 24,
    padding: 12,
    borderRadius: 10,
    background: COLORS.cardBg,
    boxShadow: "0 4px 14px rgba(8,46,51,0.06)",
  };

  const siteTitleStyle = {
    margin: 0,
    fontSize: 20,
    color: COLORS.midDark,
    fontWeight: 700,
  };

  const navStyle = {
    marginLeft: "auto",
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  };

  const linkBase = {
    textDecoration: "none",
    padding: "8px 12px",
    borderRadius: 8,
    color: COLORS.dark,
    fontWeight: 600,
    fontSize: 14,
  };

  const activeLink = {
    background: COLORS.midLight,
    color: "#fff",
  };

  const ctaStyle = {
    marginLeft: 6,
    padding: "8px 12px",
    borderRadius: 8,
    background: COLORS.midDark,
    color: "#fff",
    textDecoration: "none",
    fontWeight: 700,
    fontSize: 14,
  };

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2 style={siteTitleStyle}>GITAM Connect</h2>

        <nav style={navStyle}>
          <Link
            to="/"
            style={{
              ...linkBase,
              ...(location.pathname === "/" ? activeLink : {}),
            }}
          >
            Feed
          </Link>

          <Link
            to="/people"
            style={{
              ...linkBase,
              ...(location.pathname === "/people" ? activeLink : {}),
            }}
          >
            People
          </Link>

          <Link
            to="/events"
            style={{
              ...linkBase,
              ...(location.pathname === "/events" ? activeLink : {}),
            }}
          >
            Events
          </Link>

          <Link
            to="/profile"
            style={{
              ...linkBase,
              ...(location.pathname === "/profile" ? activeLink : {}),
            }}
          >
            Profile
          </Link>

          <Link to="/auth" style={ctaStyle}>
            Login
          </Link>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/people" element={<People />} />
          <Route path="/chat/:threadId" element={<Chat />} />
          <Route path="/events" element={<Events />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/auth" element={<Auth />} />
        </Routes>
      </main>
    </div>
  );
}

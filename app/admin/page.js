"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import StatusBadge from "@/components/StatusBadge";

const STATUS_OPTIONS = ["Active", "Injured", "On Leave", "Inactive", "Star Player"];
const POSITIONS = ["Setter", "Spiker", "Libero", "Blocker", "Server"];

const RANDOM_NAMES = ["Aarav Singh", "Ishita Kapoor", "Vikram Chauhan", "Meera Joshi", "Aditya Rana", "Simran Kaur", "Nikhil Bose", "Tanvi Desai"];

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      const { data: myProfile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      setIsAdmin(!!myProfile?.is_admin);
    }
    const { data: teamData } = await supabase.from("teams").select("*").order("name");
    setTeams(teamData || []);
    await loadPlayers();
  }

  async function loadPlayers() {
    setLoading(true);
    const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    setPlayers(data || []);
    setLoading(false);
  }

  async function handleFieldChange(id, field, value) {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  }

  async function handleSaveRow(p) {
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: p.full_name,
        position: p.position,
        jersey_number: p.jersey_number,
        status: p.status,
        is_admin: p.is_admin,
        team_id: p.team_id || null,
      })
      .eq("id", p.id);
    setMsg(error ? error.message : `${p.full_name} updated successfully ✅`);
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete ${name}?`)) return;
    const { error } = await supabase.from("profiles").delete().eq("id", id);
    if (error) return setMsg(error.message);
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    setMsg(`${name} deleted`);
  }

  async function handleRandomInsert() {
    const name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    const position = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
    const status = STATUS_OPTIONS[Math.floor(Math.random() * STATUS_OPTIONS.length)];
    const jersey = Math.floor(Math.random() * 40) + 1;
    const imgId = Math.floor(Math.random() * 70) + 1;

    const { error } = await supabase.from("profiles").insert({
      full_name: `${name} (Test)`,
      position,
      jersey_number: jersey,
      status,
      avatar_url: `https://i.pravatar.cc/300?img=${imgId}`,
    });
    if (error) return setMsg(error.message);
    await loadPlayers();
    setMsg("Random player inserted 🎲");
  }

  if (!user) {
    return <p>Please <a href="/login" style={{ color: "#38bdf8" }}>log in</a> first.</p>;
  }
  if (!isAdmin) {
    return (
      <p>
        This page is admin-only. To become admin, run
        <code style={{ margin: "0 6px" }}>is_admin = true</code> for your email in the Supabase SQL editor
        (see the note in seed.sql).
      </p>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0 }}>Admin Panel</h2>
        <div style={{ display: "flex", gap: 10 }}>
          <a href="/admin/matches" style={{ ...btn, background: "#3b82f6", textDecoration: "none" }}>
            🏐 Manage Matches
          </a>
          <button onClick={handleRandomInsert} style={btn}>🎲 Insert Random Player</button>
        </div>
      </div>
      {msg && <p style={{ color: "#38bdf8" }}>{msg}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#94a3b8", fontSize: 13 }}>
                <th style={th}>Photo</th>
                <th style={th}>Name</th>
                <th style={th}>Position</th>
                <th style={th}>#</th>
                <th style={th}>Team</th>
                <th style={th}>Status</th>
                <th style={th}>Stats</th>
                <th style={th}>Admin?</th>
                <th style={th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} style={{ borderTop: "1px solid #334155" }}>
                  <td style={td}>
                    <img src={p.avatar_url || "https://i.pravatar.cc/100"} alt=""
                      style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
                  </td>
                  <td style={td}>
                    <input style={cellInput} value={p.full_name || ""}
                      onChange={(e) => handleFieldChange(p.id, "full_name", e.target.value)} />
                  </td>
                  <td style={td}>
                    <select style={cellInput} value={p.position || "Spiker"}
                      onChange={(e) => handleFieldChange(p.id, "position", e.target.value)}>
                      {POSITIONS.map((pos) => <option key={pos}>{pos}</option>)}
                    </select>
                  </td>
                  <td style={td}>
                    <input type="number" style={{ ...cellInput, width: 55 }} value={p.jersey_number || ""}
                      onChange={(e) => handleFieldChange(p.id, "jersey_number", e.target.value)} />
                  </td>
                  <td style={td}>
                    <select style={cellInput} value={p.team_id || ""}
                      onChange={(e) => handleFieldChange(p.id, "team_id", e.target.value)}>
                      <option value="">No Team</option>
                      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </td>
                  <td style={td}>
                    <select style={cellInput} value={p.status}
                      onChange={(e) => handleFieldChange(p.id, "status", e.target.value)}>
                      {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <div style={{ marginTop: 4 }}><StatusBadge status={p.status} /></div>
                  </td>
                  <td style={{ ...td, fontSize: 12, color: "#94a3b8", whiteSpace: "nowrap" }}>
                    🏆{p.matches_won || 0} · 🧱{p.blocks_count || 0}
                  </td>
                  <td style={td}>
                    <input type="checkbox" checked={!!p.is_admin}
                      onChange={(e) => handleFieldChange(p.id, "is_admin", e.target.checked)} />
                  </td>
                  <td style={{ ...td, display: "flex", gap: 6 }}>
                    <button style={smallBtn} onClick={() => handleSaveRow(p)}>Save</button>
                    <button style={{ ...smallBtn, background: "#ef4444" }}
                      onClick={() => handleDelete(p.id, p.full_name)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const th = { padding: "8px 10px" };
const td = { padding: "8px 10px", verticalAlign: "middle" };
const cellInput = {
  padding: "6px 8px",
  borderRadius: 6,
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#fff",
  width: "100%",
};
const btn = {
  padding: "10px 16px",
  borderRadius: 8,
  border: "none",
  background: "#8b5cf6",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
};
const smallBtn = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "none",
  background: "#22c55e",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 12,
};

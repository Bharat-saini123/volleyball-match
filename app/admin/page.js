"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import StatusBadge from "@/components/StatusBadge";
import { toast } from "react-toastify";

const STATUS_OPTIONS = ["Active", "Injured", "On Leave", "Inactive", "Star Player"];
const POSITIONS = ["Setter", "Spiker", "Libero", "Blocker", "Server"];

const RANDOM_NAMES = ["Aarav Singh", "Ishita Kapoor", "Vikram Chauhan", "Meera Joshi", "Aditya Rana", "Simran Kaur", "Nikhil Bose", "Tanvi Desai"];

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showTeamPanel, setShowTeamPanel] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([]);
  const [captainId, setCaptainId] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);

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
    if (error) return toast.error(error.message);
    toast.success(`${p.full_name} updated successfully`);
  }

  async function handleDelete(id, name) {
    if (!confirm(`Delete ${name}?`)) return;
    const { error } = await supabase.from("profiles").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setPlayers((prev) => prev.filter((p) => p.id !== id));
    toast.success(`${name} deleted`);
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
    if (error) return toast.error(error.message);
    await loadPlayers();
    toast.success("Random player inserted 🎲");
  }

  function togglePlayerForNewTeam(id) {
    setSelectedPlayerIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      // If captain was removed from selection, clear captain
      if (!next.includes(captainId)) setCaptainId("");
      return next;
    });
  }

  async function handleCreateTeam(e) {
    e.preventDefault();
    if (!teamName.trim()) return toast.error("Please enter a team name");
    if (selectedPlayerIds.length === 0) return toast.error("Please select at least one player");
    if (!captainId) return toast.error("Please select a captain from the chosen players");

    setCreatingTeam(true);

    const { data: newTeam, error: teamError } = await supabase
      .from("teams")
      .insert({ name: teamName.trim() })
      .select()
      .single();

    if (teamError) {
      setCreatingTeam(false);
      return toast.error(teamError.message);
    }

    const { error: assignError } = await supabase
      .from("profiles")
      .update({ team_id: newTeam.id })
      .in("id", selectedPlayerIds);

    if (assignError) {
      setCreatingTeam(false);
      return toast.error(assignError.message);
    }

    const { error: captainError } = await supabase
      .from("teams")
      .update({ captain_id: captainId })
      .eq("id", newTeam.id);

    if (captainError) {
      setCreatingTeam(false);
      return toast.error(captainError.message);
    }

    toast.success(`Team "${newTeam.name}" created with ${selectedPlayerIds.length} players 🏐`);
    setTeamName("");
    setSelectedPlayerIds([]);
    setCaptainId("");
    setShowTeamPanel(false);
    setCreatingTeam(false);
    init();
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

  const captainChoices = players.filter((p) => selectedPlayerIds.includes(p.id));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0 }}>Admin Panel</h2>
        <div style={{ display: "flex", gap: 10 }}>
          <a href="/admin/matches" style={{ ...btn, background: "#3b82f6", textDecoration: "none" }}>
            🏐 Manage Matches
          </a>
          <button onClick={() => setShowTeamPanel((s) => !s)} style={{ ...btn, background: "#8b5cf6" }}>
            + New Team
          </button>
          <button onClick={handleRandomInsert} style={btn}>🎲 Insert Random Player</button>
        </div>
      </div>

      {showTeamPanel && (
        <form onSubmit={handleCreateTeam} style={teamPanel}>
          <h3 style={{ marginTop: 0 }}>Create New Team</h3>
          <input
            style={input}
            placeholder="Team name"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
          />

          <p style={{ fontSize: 13, color: "#94a3b8", margin: "14px 0 6px" }}>
            Select players for this team:
          </p>
          <div style={playerGrid}>
            {players.map((p) => (
              <label key={p.id} style={playerCheckLabel}>
                <input
                  type="checkbox"
                  checked={selectedPlayerIds.includes(p.id)}
                  onChange={() => togglePlayerForNewTeam(p.id)}
                />
                <img src={p.avatar_url || "https://i.pravatar.cc/60"} alt=""
                  style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
                {p.full_name}
              </label>
            ))}
          </div>

          {selectedPlayerIds.length > 0 && (
            <>
              <p style={{ fontSize: 13, color: "#94a3b8", margin: "14px 0 6px" }}>
                Select captain (from chosen players):
              </p>
              <select style={input} value={captainId} onChange={(e) => setCaptainId(e.target.value)}>
                <option value="">Select captain</option>
                {captainChoices.map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="submit" disabled={creatingTeam} style={btn}>
              {creatingTeam ? "Creating..." : "Create Team"}
            </button>
            <button type="button" style={{ ...btn, background: "#334155" }} onClick={() => setShowTeamPanel(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {teams.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
          {teams.map((t) => (
            <span key={t.id} style={teamChip}>
              {t.name}
              {t.captain_id && (
                <span style={{ color: "#94a3b8" }}>
                  {" "}· 👑 {players.find((p) => p.id === t.captain_id)?.full_name || "—"}
                </span>
              )}
            </span>
          ))}
        </div>
      )}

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
const input = {
  padding: "10px 12px",
  borderRadius: 8,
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
const teamPanel = {
  background: "#1e293b",
  border: "1px solid #334155",
  borderRadius: 14,
  padding: 20,
  marginBottom: 24,
};
const playerGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
  gap: 8,
  maxHeight: 220,
  overflowY: "auto",
  padding: 8,
  background: "#0f172a",
  borderRadius: 8,
  border: "1px solid #334155",
};
const playerCheckLabel = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 13,
  cursor: "pointer",
};
const teamChip = {
  padding: "6px 12px",
  borderRadius: 999,
  background: "#1e293b",
  border: "1px solid #334155",
  fontSize: 13,
};

"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function AdminMatchesPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    match_date: new Date().toISOString().slice(0, 10),
    team_a_id: "",
    team_b_id: "",
    team_a_score: 0,
    team_b_score: 0,
    points_target: 25,
    captain_a_id: "",
    captain_b_id: "",
    status: "completed",
    notes: "",
  });
  const [teamAPlayers, setTeamAPlayers] = useState([]); // [{profile_id, blocks}]
  const [teamBPlayers, setTeamBPlayers] = useState([]);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: myProfile } = await supabase
        .from("profiles").select("is_admin").eq("auth_user_id", user.id).maybeSingle();
      setIsAdmin(!!myProfile?.is_admin);
    }
    setChecked(true);

    const [{ data: teamData }, { data: playerData }, { data: matchData }] = await Promise.all([
      supabase.from("teams").select("*").order("name"),
      supabase.from("profiles").select("id, full_name, team_id"),
      supabase.from("matches").select("*").order("match_date", { ascending: false }),
    ]);
    setTeams(teamData || []);
    setPlayers(playerData || []);
    setMatches(matchData || []);
  }

  function playersOf(teamId) {
    return players.filter((p) => p.team_id === teamId);
  }

  function togglePlayer(side, profileId) {
    const setFn = side === "A" ? setTeamAPlayers : setTeamBPlayers;
    const list = side === "A" ? teamAPlayers : teamBPlayers;
    if (list.find((p) => p.profile_id === profileId)) {
      setFn(list.filter((p) => p.profile_id !== profileId));
    } else {
      setFn([...list, { profile_id: profileId, blocks: 0 }]);
    }
  }

  function setBlocks(side, profileId, blocks) {
    const setFn = side === "A" ? setTeamAPlayers : setTeamBPlayers;
    const list = side === "A" ? teamAPlayers : teamBPlayers;
    setFn(list.map((p) => (p.profile_id === profileId ? { ...p, blocks: Number(blocks) } : p)));
  }

  async function handleAddTeam() {
    const name = prompt("New team name:");
    if (!name) return;
    const { error } = await supabase.from("teams").insert({ name });
    if (error) return setMsg(error.message);
    init();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg("");

    if (!form.team_a_id || !form.team_b_id) return setMsg("Please select both teams.");
    if (form.team_a_id === form.team_b_id) return setMsg("Team A and Team B must be different.");

    const { error } = await supabase.rpc("record_match", {
      p_match_date: form.match_date,
      p_team_a_id: form.team_a_id,
      p_team_b_id: form.team_b_id,
      p_team_a_score: Number(form.team_a_score),
      p_team_b_score: Number(form.team_b_score),
      p_points_target: Number(form.points_target),
      p_captain_a_id: form.captain_a_id || null,
      p_captain_b_id: form.captain_b_id || null,
      p_status: form.status,
      p_notes: form.notes,
      p_team_a_players: teamAPlayers,
      p_team_b_players: teamBPlayers,
    });

    if (error) return setMsg(error.message);
    setMsg("Match recorded and player stats updated ✅");
    setTeamAPlayers([]);
    setTeamBPlayers([]);
    init();
  }

  async function handleDeleteMatch(id) {
    if (!confirm("Delete this match? Player stats will be reversed.")) return;
    const { error } = await supabase.rpc("delete_match", { p_match_id: id });
    if (error) return setMsg(error.message);
    setMatches((prev) => prev.filter((m) => m.id !== id));
    setMsg("Match deleted, stats reversed.");
  }

  function teamName(id) {
    return teams.find((t) => t.id === id)?.name || "—";
  }

  if (!checked) return <p>Loading...</p>;
  if (!isAdmin) return <p>This page is admin-only.</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h2 style={{ margin: 0 }}>Add Match Result</h2>
        <button onClick={handleAddTeam} style={smallBtn}>+ New Team</button>
      </div>
      {msg && <p style={{ color: "#38bdf8" }}>{msg}</p>}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 40 }}>
        <div style={row}>
          <input type="date" style={input} value={form.match_date}
            onChange={(e) => setForm((f) => ({ ...f, match_date: e.target.value }))} />
          <select style={input} value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
            <option value="completed">Completed</option>
            <option value="live">Live</option>
            <option value="upcoming">Upcoming</option>
          </select>
          <input type="number" style={input} placeholder="Points target" value={form.points_target}
            onChange={(e) => setForm((f) => ({ ...f, points_target: e.target.value }))} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <TeamPanel
            label="Team A"
            teams={teams}
            teamId={form.team_a_id}
            onTeamChange={(v) => { setForm((f) => ({ ...f, team_a_id: v, captain_a_id: "" })); setTeamAPlayers([]); }}
            score={form.team_a_score}
            onScoreChange={(v) => setForm((f) => ({ ...f, team_a_score: v }))}
            captainId={form.captain_a_id}
            onCaptainChange={(v) => setForm((f) => ({ ...f, captain_a_id: v }))}
            rosterPlayers={playersOf(form.team_a_id)}
            selectedPlayers={teamAPlayers}
            onTogglePlayer={(pid) => togglePlayer("A", pid)}
            onBlocksChange={(pid, b) => setBlocks("A", pid, b)}
          />
          <TeamPanel
            label="Team B"
            teams={teams}
            teamId={form.team_b_id}
            onTeamChange={(v) => { setForm((f) => ({ ...f, team_b_id: v, captain_b_id: "" })); setTeamBPlayers([]); }}
            score={form.team_b_score}
            onScoreChange={(v) => setForm((f) => ({ ...f, team_b_score: v }))}
            captainId={form.captain_b_id}
            onCaptainChange={(v) => setForm((f) => ({ ...f, captain_b_id: v }))}
            rosterPlayers={playersOf(form.team_b_id)}
            selectedPlayers={teamBPlayers}
            onTogglePlayer={(pid) => togglePlayer("B", pid)}
            onBlocksChange={(pid, b) => setBlocks("B", pid, b)}
          />
        </div>

        <textarea style={{ ...input, minHeight: 60 }} placeholder="Notes (optional)" value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />

        <button type="submit" style={btn}>Save Match</button>
      </form>

      <h2>Recorded Matches</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {matches.map((m) => (
          <div key={m.id} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>
              {m.match_date} — {teamName(m.team_a_id)} {m.team_a_score} : {m.team_b_score} {teamName(m.team_b_id)}
              {" "}<i style={{ color: "#64748b", fontSize: 12 }}>({m.status})</i>
            </span>
            <button style={{ ...smallBtn, background: "#ef4444" }} onClick={() => handleDeleteMatch(m.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeamPanel({ label, teams, teamId, onTeamChange, score, onScoreChange, captainId, onCaptainChange,
  rosterPlayers, selectedPlayers, onTogglePlayer, onBlocksChange }) {
  return (
    <div style={card}>
      <h4 style={{ marginTop: 0 }}>{label}</h4>
      <select style={input} value={teamId} onChange={(e) => onTeamChange(e.target.value)}>
        <option value="">Select team</option>
        {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <input type="number" style={{ ...input, marginTop: 8 }} placeholder="Score" value={score}
        onChange={(e) => onScoreChange(e.target.value)} />
      <select style={{ ...input, marginTop: 8 }} value={captainId} onChange={(e) => onCaptainChange(e.target.value)}>
        <option value="">Select captain</option>
        {rosterPlayers.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
      </select>

      <p style={{ fontSize: 12, color: "#94a3b8", margin: "12px 0 6px" }}>Players who played (check + blocks):</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 160, overflowY: "auto" }}>
        {rosterPlayers.length === 0 && <p style={{ fontSize: 12, color: "#64748b" }}>No players assigned to this team yet.</p>}
        {rosterPlayers.map((p) => {
          const sel = selectedPlayers.find((sp) => sp.profile_id === p.id);
          return (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={!!sel} onChange={() => onTogglePlayer(p.id)} />
              <span style={{ flex: 1 }}>{p.full_name}</span>
              {sel && (
                <input type="number" style={{ ...input, width: 55, padding: "4px 6px" }} placeholder="blocks"
                  value={sel.blocks} onChange={(e) => onBlocksChange(p.id, e.target.value)} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const row = { display: "flex", gap: 10 };
const card = { background: "#1e293b", border: "1px solid #334155", borderRadius: 14, padding: 16 };
const input = {
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#fff",
  width: "100%",
};
const btn = {
  padding: "12px",
  borderRadius: 8,
  border: "none",
  background: "#22c55e",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
};
const smallBtn = {
  padding: "6px 12px",
  borderRadius: 6,
  border: "none",
  background: "#8b5cf6",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 12,
};

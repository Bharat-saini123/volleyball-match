"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

const STATUS_COLORS = {
  completed: "#22c55e",
  live: "#ef4444",
  upcoming: "#f59e0b",
};

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState({});
  const [players, setPlayers] = useState({});
  const [matchPlayers, setMatchPlayers] = useState({});
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const [{ data: matchData }, { data: teamData }, { data: profileData }] = await Promise.all([
      supabase.from("matches").select("*").order("match_date", { ascending: false }),
      supabase.from("teams").select("*"),
      supabase.from("profiles").select("id, full_name, avatar_url"),
    ]);

    const teamMap = {};
    (teamData || []).forEach((t) => (teamMap[t.id] = t.name));
    setTeams(teamMap);

    const playerMap = {};
    (profileData || []).forEach((p) => (playerMap[p.id] = p));
    setPlayers(playerMap);

    setMatches(matchData || []);
    setLoading(false);
  }

  async function toggleExpand(matchId) {
    if (expanded === matchId) {
      setExpanded(null);
      return;
    }
    setExpanded(matchId);
    if (!matchPlayers[matchId]) {
      const { data } = await supabase.from("match_players").select("*").eq("match_id", matchId);
      setMatchPlayers((prev) => ({ ...prev, [matchId]: data || [] }));
    }
  }

  if (loading) return <p>Loading matches...</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: "26px", margin: 0 }}>Match Results</h1>
          <p style={{ color: "#94a3b8", margin: "4px 0 0" }}>{matches.length} matches recorded</p>
        </div>
        <a href="/admin/matches" style={{ ...addBtn }}>+ Add Match</a>
      </div>

      {matches.length === 0 && <p style={{ color: "#94a3b8" }}>No matches recorded yet.</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {matches.map((m) => {
          const teamAName = teams[m.team_a_id] || "Team A";
          const teamBName = teams[m.team_b_id] || "Team B";
          const aWon = m.winner_team_id === m.team_a_id;
          const bWon = m.winner_team_id === m.team_b_id;
          const mp = matchPlayers[m.id] || [];
          const teamAPlayers = mp.filter((x) => x.team_side === "A");
          const teamBPlayers = mp.filter((x) => x.team_side === "B");

          return (
            <div key={m.id} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 12, color: "#94a3b8" }}>{m.match_date}</span>
                <span style={{
                  fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999,
                  background: STATUS_COLORS[m.status] + "22", color: STATUS_COLORS[m.status],
                  textTransform: "uppercase", letterSpacing: 0.5,
                }}>
                  {m.status}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontWeight: 800, fontSize: 17, color: aWon ? "#22c55e" : "#e2e8f0" }}>
                    {teamAName} {aWon && "🏆"}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 900 }}>{m.team_a_score}</div>
                </div>
                <div style={{ color: "#64748b", fontWeight: 700 }}>VS</div>
                <div style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontWeight: 800, fontSize: 17, color: bWon ? "#22c55e" : "#e2e8f0" }}>
                    {teamBName} {bWon && "🏆"}
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 900 }}>{m.team_b_score}</div>
                </div>
              </div>

              <p style={{ textAlign: "center", color: "#64748b", fontSize: 12, margin: "8px 0 0" }}>
                Points target: {m.points_target}
                {m.notes ? ` · ${m.notes}` : ""}
              </p>

              <button onClick={() => toggleExpand(m.id)} style={expandBtn}>
                {expanded === m.id ? "Hide Details ▲" : "Show Captains & Players ▼"}
              </button>

              {expanded === m.id && (
                <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <TeamDetail
                    name={teamAName}
                    captain={players[m.captain_a_id]}
                    playerList={teamAPlayers}
                    players={players}
                  />
                  <TeamDetail
                    name={teamBName}
                    captain={players[m.captain_b_id]}
                    playerList={teamBPlayers}
                    players={players}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TeamDetail({ name, captain, playerList, players }) {
  return (
    <div>
      <h4 style={{ margin: "0 0 6px", fontSize: 13, color: "#94a3b8" }}>{name}</h4>
      {captain && (
        <p style={{ fontSize: 13, margin: "0 0 8px" }}>
          👑 Captain: <b>{captain.full_name}</b>
        </p>
      )}
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
        {playerList.map((mp) => (
          <li key={mp.id} style={{ marginBottom: 4 }}>
            {players[mp.profile_id]?.full_name || "Unknown"} — {mp.blocks} blocks
          </li>
        ))}
        {playerList.length === 0 && <li style={{ color: "#64748b" }}>No players listed</li>}
      </ul>
    </div>
  );
}

const card = {
  background: "#1e293b",
  border: "1px solid #334155",
  borderRadius: 16,
  padding: 18,
};
const expandBtn = {
  width: "100%",
  marginTop: 12,
  padding: "8px",
  borderRadius: 8,
  border: "1px solid #334155",
  background: "transparent",
  color: "#94a3b8",
  fontSize: 12,
  cursor: "pointer",
};
const addBtn = {
  padding: "9px 16px",
  borderRadius: 8,
  background: "#8b5cf6",
  color: "#fff",
  fontWeight: 700,
  fontSize: 13,
  textDecoration: "none",
};

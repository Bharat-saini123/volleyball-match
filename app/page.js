"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import StatusBadge from "@/components/StatusBadge";

export default function HomePage() {
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlayers();
  }, []);

  async function loadPlayers() {
    setLoading(true);
    const [{ data: playerData, error }, { data: teamData }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("teams").select("*"),
    ]);
    if (!error) setPlayers(playerData || []);
    setTeams(teamData || []);
    setLoading(false);
  }

  function teamName(teamId) {
    return teams.find((t) => t.id === teamId)?.name;
  }

  if (loading) return <p>Loading players...</p>;

  return (
    <div>
      <h1 style={{ fontSize: "26px", marginBottom: "4px" }}>Player Roster</h1>
      <p style={{ color: "#94a3b8", marginBottom: "24px" }}>
        {players.length} registered players
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
          gap: "18px",
        }}
      >
        {players.map((p) => (
          <div
            key={p.id}
            style={{
              background: "#1e293b",
              border: "1px solid #334155",
              borderRadius: "16px",
              padding: "18px",
              textAlign: "center",
              transition: "transform 0.2s",
            }}
          >
            <img
              src={p.avatar_url || "https://i.pravatar.cc/300"}
              alt={p.full_name}
              style={{
                width: 84,
                height: 84,
                borderRadius: "50%",
                objectFit: "cover",
                border: "3px solid #334155",
                marginBottom: "10px",
              }}
            />
            <h3 style={{ margin: "4px 0 2px" }}>{p.full_name}</h3>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 6px" }}>
              #{p.jersey_number ?? "--"} · {p.position}
            </p>
            {teamName(p.team_id) && (
              <p style={{ color: "#64748b", fontSize: "12px", margin: "0 0 10px" }}>
                Team: {teamName(p.team_id)}
              </p>
            )}
            <div style={{ marginBottom: 10 }}>
              <StatusBadge status={p.status} />
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 14, fontSize: 11, color: "#94a3b8" }}>
              <span>🏆 {p.matches_won || 0} wins</span>
              <span>🧱 {p.blocks_count || 0} blocks</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import StatusBadge from "@/components/StatusBadge";
import { ensureProfileExists } from "@/lib/ensureProfile";

const STATUS_OPTIONS = ["Active", "Injured", "On Leave", "Inactive", "Star Player"];

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [teams, setTeams] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUser(user);

    const { data: teamList } = await supabase.from("teams").select("*").order("name");
    setTeams(teamList || []);

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
    } else {
      // Profile row is missing (an earlier signup attempt failed) - create it now
      const created = await ensureProfileExists();
      setProfile(created);
    }
  }

  function update(k, v) {
    setProfile((p) => ({ ...p, [k]: v }));
  }

  async function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file || !user) return;
    setUploading(true);
    const filePath = `${user.id}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      setMsg(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(filePath);
    update("avatar_url", pub.publicUrl);
    setUploading(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        phone: profile.phone,
        position: profile.position,
        jersey_number: profile.jersey_number,
        height_cm: profile.height_cm,
        status: profile.status,
        bio: profile.bio,
        avatar_url: profile.avatar_url,
        team_id: profile.team_id || null,
      })
      .eq("auth_user_id", user.id);

    setMsg(error ? error.message : "Profile updated successfully ✅");
  }

  if (!user) {
    return (
      <p>
        Please <a href="/login" style={{ color: "#38bdf8" }}>log in</a> to view your profile.
      </p>
    );
  }
  if (!profile) return <p>Loading...</p>;

  const teamName = teams.find((t) => t.id === profile.team_id)?.name;

  return (
    <div style={{ maxWidth: 460, margin: "0 auto" }}>
      <h2>My Profile</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
        <img
          src={profile.avatar_url || "https://i.pravatar.cc/300"}
          alt="avatar"
          style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }}
        />
        <div>
          <input type="file" accept="image/*" onChange={handleImageUpload} />
          {uploading && <p style={{ fontSize: 12, color: "#94a3b8" }}>Uploading...</p>}
        </div>
      </div>

      <div style={{ marginBottom: 14, display: "flex", gap: 10, alignItems: "center" }}>
        <StatusBadge status={profile.status} />
        {teamName && (
          <span style={{ fontSize: 13, color: "#94a3b8" }}>Team: <b style={{ color: "#e2e8f0" }}>{teamName}</b></span>
        )}
      </div>

      <div style={statsRow}>
        <StatBox label="Matches Played" value={profile.matches_played || 0} />
        <StatBox label="Matches Won" value={profile.matches_won || 0} />
        <StatBox label="Total Blocks" value={profile.blocks_count || 0} />
      </div>

      <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
        <input style={input} placeholder="Full Name" value={profile.full_name || ""}
          onChange={(e) => update("full_name", e.target.value)} />
        <input style={input} placeholder="Phone" value={profile.phone || ""}
          onChange={(e) => update("phone", e.target.value)} />
        <select style={input} value={profile.position || "Spiker"}
          onChange={(e) => update("position", e.target.value)}>
          <option>Setter</option>
          <option>Spiker</option>
          <option>Libero</option>
          <option>Blocker</option>
          <option>Server</option>
        </select>
        <select style={input} value={profile.team_id || ""}
          onChange={(e) => update("team_id", e.target.value)}>
          <option value="">No Team</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input type="number" style={input} placeholder="Jersey Number" value={profile.jersey_number || ""}
          onChange={(e) => update("jersey_number", e.target.value)} />
        <input type="number" style={input} placeholder="Height (cm)" value={profile.height_cm || ""}
          onChange={(e) => update("height_cm", e.target.value)} />
        <select style={input} value={profile.status} onChange={(e) => update("status", e.target.value)}>
          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <textarea style={{ ...input, minHeight: 70 }} placeholder="Bio" value={profile.bio || ""}
          onChange={(e) => update("bio", e.target.value)} />
        <button type="submit" style={btn}>Save Changes</button>
      </form>
      {msg && <p style={{ color: "#38bdf8" }}>{msg}</p>}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div style={{
      flex: 1,
      background: "#1e293b",
      border: "1px solid #334155",
      borderRadius: 12,
      padding: "12px 8px",
      textAlign: "center",
    }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: "#38bdf8" }}>{value}</div>
      <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{label}</div>
    </div>
  );
}

const statsRow = { display: "flex", gap: 10 };
const input = {
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #334155",
  background: "#0f172a",
  color: "#fff",
};
const btn = {
  padding: "10px 12px",
  borderRadius: 8,
  border: "none",
  background: "#22c55e",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
};

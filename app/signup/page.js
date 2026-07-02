"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    position: "Spiker",
    jersey_number: "",
  });
  const [msg, setMsg] = useState("");
  const router = useRouter();

  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleSignup(e) {
    e.preventDefault();
    setMsg("");

    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    });
    if (error) return setMsg(error.message);

    const profileData = {
      full_name: form.full_name,
      position: form.position,
      jersey_number: form.jersey_number ? Number(form.jersey_number) : null,
    };

    if (data.session) {
      // Email confirmation is OFF - session available immediately, create profile now
      const { error: profileError } = await supabase.from("profiles").insert({
        auth_user_id: data.user.id,
        email: form.email,
        status: "Active",
        ...profileData,
      });
      if (profileError) return setMsg(profileError.message);
      setMsg("Signup successful! Profile created ✅");
      setTimeout(() => router.push("/profile"), 1200);
    } else {
      // Email confirmation is ON - no session yet, so profile insert would be
      // blocked by RLS. Save the data locally; profile will be created on first login.
      localStorage.setItem("pendingProfile", JSON.stringify(profileData));
      setMsg("Signup successful! Please confirm your email (check inbox), then log in.");
      setTimeout(() => router.push("/login"), 2000);
    }
  }

  return (
    <div style={{ maxWidth: 380, margin: "40px auto" }}>
      <h2>Player Signup</h2>
      <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <input placeholder="Full Name" required style={input}
          value={form.full_name} onChange={(e) => update("full_name", e.target.value)} />
        <input type="email" placeholder="Email" required style={input}
          value={form.email} onChange={(e) => update("email", e.target.value)} />
        <input type="password" placeholder="Password" required style={input}
          value={form.password} onChange={(e) => update("password", e.target.value)} />
        <select style={input} value={form.position} onChange={(e) => update("position", e.target.value)}>
          <option>Setter</option>
          <option>Spiker</option>
          <option>Libero</option>
          <option>Blocker</option>
          <option>Server</option>
        </select>
        <input type="number" placeholder="Jersey Number" style={input}
          value={form.jersey_number} onChange={(e) => update("jersey_number", e.target.value)} />
        <button type="submit" style={btn}>Signup</button>
      </form>
      {msg && <p style={{ color: "#38bdf8" }}>{msg}</p>}
    </div>
  );
}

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

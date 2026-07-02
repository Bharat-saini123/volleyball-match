"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { ensureProfileExists } from "@/lib/ensureProfile";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const router = useRouter();

  async function handleLogin(e) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg(error.message);

    // If profile wasn't created at signup time due to email confirmation,
    // we now have a session, so it's safe to create it here.
    await ensureProfileExists();

    router.push("/profile");
  }

  return (
    <div style={{ maxWidth: 360, margin: "40px auto" }}>
      <h2>Login</h2>
      <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={input}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={input}
        />
        <button type="submit" style={btn}>Login</button>
      </form>
      {msg && <p style={{ color: "#f87171" }}>{msg}</p>}
      <p style={{ marginTop: 14, fontSize: 14 }}>
        Don't have an account? <a href="/signup" style={{ color: "#38bdf8" }}>Sign up</a>
      </p>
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

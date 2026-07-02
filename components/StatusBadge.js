"use client";

const STATUS_CONFIG = {
  "Star Player": { emoji: "🌟", from: "#f59e0b", to: "#ef4444", glow: true },
  Active: { emoji: "🏐", from: "#22c55e", to: "#16a34a", glow: true },
  Injured: { emoji: "🩹", from: "#ef4444", to: "#b91c1c", glow: false },
  "On Leave": { emoji: "🧳", from: "#f59e0b", to: "#d97706", glow: false },
  Inactive: { emoji: "💤", from: "#6b7280", to: "#4b5563", glow: false },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG["Active"];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "5px 14px",
        borderRadius: "999px",
        fontSize: "12.5px",
        fontWeight: 700,
        letterSpacing: "0.02em",
        color: "#fff",
        background: `linear-gradient(135deg, ${cfg.from}, ${cfg.to})`,
        boxShadow: cfg.glow
          ? `0 0 0 1px rgba(255,255,255,0.15) inset, 0 4px 14px ${cfg.from}55`
          : "0 2px 6px rgba(0,0,0,0.15)",
        animation: cfg.glow ? "pulseGlow 2.2s ease-in-out infinite" : "none",
      }}
    >
      <span style={{ fontSize: "13px" }}>{cfg.emoji}</span>
      {status}
      <style>{`
        @keyframes pulseGlow {
          0%, 100% { filter: brightness(1); transform: scale(1); }
          50% { filter: brightness(1.18); transform: scale(1.04); }
        }
      `}</style>
    </span>
  );
}

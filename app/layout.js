export const metadata = {
  title: "Volleyball Team | Player Roster",
  description: "Team ke saare players aur unka status",
};

import ToastProvider from "@/components/ToastProvider";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "'Segoe UI', system-ui, -apple-system, sans-serif",
          background:
            "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
          minHeight: "100vh",
          color: "#e2e8f0",
        }}
      >
        <nav
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "16px 32px",
            borderBottom: "1px solid #334155",
            position: "sticky",
            top: 0,
            background: "rgba(15,23,42,0.85)",
            backdropFilter: "blur(8px)",
            zIndex: 10,
          }}
        >
          <a
            href="/"
            style={{
              color: "#fff",
              fontWeight: 800,
              fontSize: "19px",
              textDecoration: "none",
            }}
          >
            🏐 Team Roster
          </a>
          <div style={{ display: "flex", gap: "18px" }}>
            <a href="/matches" style={navLink}>
              Matches
            </a>
            <a href="/profile" style={navLink}>
              My Profile
            </a>
            <a href="/admin" style={navLink}>
              Admin
            </a>
            <a href="/login" style={navLink}>
              Login
            </a>
          </div>
        </nav>
        <main style={{ padding: "28px 20px", maxWidth: 1100, margin: "0 auto" }}>
          {children}
        </main>
        <ToastProvider />
      </body>
    </html>
  );
}

const navLink = {
  color: "#94a3b8",
  textDecoration: "none",
  fontSize: "14px",
  fontWeight: 600,
};

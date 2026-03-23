import type { SessionPayload } from "@/lib/auth";

export default function Header({ 
  session, 
  isCollapsed, 
  onToggle 
}: { 
  session: SessionPayload;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className={`header ${isCollapsed ? "full-width" : ""}`}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button 
          onClick={onToggle}
          style={{ 
            background: "none", border: "none", cursor: "pointer", fontSize: 20, 
            color: "#64748b", padding: "4px 8px", borderRadius: 4, display: "flex", alignItems: "center"
          }}
          className="hover:bg-gray-100"
        >
          {isCollapsed ? "→" : "☰"}
        </button>
        <span style={{ fontSize: 13, color: "#64748b" }}>📅 {dateStr}</span>
      </div>
      <div className="header-right">
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: "var(--primary)",
            color: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          {session.name.charAt(0).toUpperCase()}
        </div>
        <span style={{ fontSize: 13, fontWeight: 500, color: "#1e293b" }}>
          Hi, {session.name || session.email}
        </span>
      </div>
    </header>
  );
}

import { getDashboardStats } from "@/actions/sales";
import Link from "next/link";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 className="page-title">Dashboard Overview</h1>
        <div style={{ fontSize: 13, color: "#64748b", background: "white", padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
          📅 {new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid-4" style={{ marginBottom: 28, gap: 20 }}>
        <div className="stat-card" style={{ 
          background: "linear-gradient(135deg, #0f6b5c 0%, #15803d 100%)", 
          color: "white", border: "none", boxShadow: "0 10px 15px -3px rgba(15, 107, 92, 0.2)",
          transition: "transform 0.2s ease"
        }}>
          <div className="icon" style={{ background: "rgba(255,255,255,0.2)", color: "white" }}>💰</div>
          <div className="label" style={{ color: "rgba(255,255,255,0.8)" }}>Today's Sales</div>
          <div className="value" style={{ color: "white" }}>LKR {stats.todaySales.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>

        <div className="stat-card" style={{ 
          background: "white", borderLeft: "4px solid #f59e0b",
          transition: "transform 0.2s ease"
        }}>
          <div className="icon" style={{ background: "#fef3c7", color: "#b45309" }}>⚠️</div>
          <div className="label">Low Stock</div>
          <div className="value">{stats.lowStockItems}</div>
        </div>

        <div className="stat-card" style={{ 
          background: "white", borderLeft: "4px solid #ef4444",
          transition: "transform 0.2s ease"
        }}>
          <div className="icon" style={{ background: "#fee2e2", color: "#991b1b" }}>📅</div>
          <div className="label">Expiring Soon</div>
          <div className="value">{stats.expiringItems}</div>
        </div>

        <div className="stat-card" style={{ 
          background: "white", borderLeft: "4px solid #3b82f6",
          transition: "transform 0.2s ease"
        }}>
          <div className="icon" style={{ background: "#dbeafe", color: "#1e40af" }}>🧾</div>
          <div className="label">Orders Today</div>
          <div className="value">{stats.todayCount}</div>
        </div>
      </div>

      {/* Daily Sales Chart */}
      <div className="card">
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #e2e8f0" }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e293b" }}>
            📈 Daily Sales (Last 7 Days)
          </h2>
        </div>
        <div style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 180 }}>
            {stats.dailySales.map((day, i) => {
              const max = Math.max(...stats.dailySales.map((d) => d.amount), 1);
              const height = Math.max((day.amount / max) * 140, 4);
              return (
                <div
                  key={i}
                  style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}
                >
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {day.amount > 0 ? `LKR ${day.amount.toFixed(0)}` : ""}
                  </span>
                  <div
                    style={{
                      width: "100%",
                      height: `${height}px`,
                      background: "linear-gradient(180deg, var(--primary) 0%, #1a9980 100%)",
                      borderRadius: "6px 6px 0 0",
                      transition: "height 0.3s ease",
                    }}
                  />
                  <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>{day.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alerts Panels */}
      <div className="grid-2" style={{ marginTop: 28, gap: 24, alignItems: "flex-start" }}>
        {/* Low Stock Alert */}
        <div className="card" style={{ transition: "all 0.3s ease", border: "1px solid #e2e8f0" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#1e293b", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "#ef4444" }}>🔥</span> Critical Low Stock
            </h2>
            <Link href="/low-stock" style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
              View All →
            </Link>
          </div>
          <div style={{ padding: "0 20px" }}>
            {stats.lowStockAlerts.length === 0 ? (
              <div style={{ padding: "32px 0", textAlign: "center", color: "#64748b", fontSize: 14 }}>All items are well-stocked</div>
            ) : (
              stats.lowStockAlerts.map((item: any) => (
                <div key={item.id} className="alert-item" style={{ 
                  display: "flex", alignItems: "center", gap: 12, padding: "14px 0", 
                  borderBottom: "1px solid #f1f5f9", transition: "padding-left 0.2s" 
                }}>
                  <div style={{ width: 38, height: 38, background: "#fdf2f2", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, boxShadow: "inset 0 0 10px rgba(239, 68, 68, 0.05)" }}>📦</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#1e293b", fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{item.barcode}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: item.currentStock === 0 ? "#ef4444" : "#f59e0b", fontSize: 13, background: item.currentStock === 0 ? "#fef2f2" : "#fffbeb", padding: "2px 8px", borderRadius: 6 }}>{item.currentStock} units</div>
                    <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.025em" }}>Req: {item.minStock}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="card" style={{ transition: "all 0.3s ease", border: "1px solid #e2e8f0" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#1e293b", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "#f59e0b" }}>⌛</span> Expiring Soon
            </h2>
            <Link href="/expiry" style={{ fontSize: 12, color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
              View All →
            </Link>
          </div>
          <div style={{ padding: "0 20px" }}>
            {stats.expiringAlerts.length === 0 ? (
              <div style={{ padding: "32px 0", textAlign: "center", color: "#64748b", fontSize: 14 }}>No upcoming expiries</div>
            ) : (
              stats.expiringAlerts.map((st: any) => (
                <div key={st.id} className="alert-item" style={{ 
                  display: "flex", alignItems: "center", gap: 12, padding: "14px 0", 
                  borderBottom: "1px solid #f1f5f9", transition: "padding-left 0.2s" 
                }}>
                  <div style={{ width: 38, height: 38, background: "#fffbeb", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>📅</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#1e293b", fontSize: 14 }}>{st.name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{st.barcode}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: st.daysLeft <= 7 ? "#ef4444" : "#b45309", fontSize: 13, background: st.daysLeft <= 7 ? "#fef2f2" : "#fefce8", padding: "2px 8px", borderRadius: 6 }}>{st.daysLeft} days</div>
                    <div style={{ fontSize: 10, color: "#94a3b8" }}>{st.expireDate}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";

export default async function ReportsPage() {
  const tenantId = await getTenantId();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [todaySales, monthSales, topItems, totalItems, totalStock] =
    await Promise.all([
      db.sale.aggregate({
        where: { tenantId, createdAt: { gte: today } },
        _sum: { netAmount: true },
        _count: true,
      }),
      db.sale.aggregate({
        where: { tenantId, createdAt: { gte: firstDayOfMonth } },
        _sum: { netAmount: true },
        _count: true,
      }),
      db.saleItem.groupBy({
        by: ["itemId"],
        where: { sale: { tenantId } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      db.item.count({ where: { tenantId } }),
      db.stock.aggregate({
        where: { tenantId },
        _sum: { quantity: true },
      }),
    ]);

  const topItemsWithNames = await Promise.all(
    topItems.map(async (ti) => {
      const item = await db.item.findUnique({ where: { id: ti.itemId }, select: { name: true } });
      return { name: item?.name || "Unknown", quantity: ti._sum.quantity || 0 };
    })
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="icon">💰</div>
          <div className="label">Today&apos;s Revenue</div>
          <div className="value">LKR {(todaySales._sum.netAmount || 0).toFixed(0)}</div>
        </div>
        <div className="stat-card">
          <div className="icon">🧾</div>
          <div className="label">Today&apos;s Transactions</div>
          <div className="value">{todaySales._count}</div>
        </div>
        <div className="stat-card">
          <div className="icon">📅</div>
          <div className="label">Monthly Revenue</div>
          <div className="value">LKR {(monthSales._sum.netAmount || 0).toFixed(0)}</div>
        </div>
        <div className="stat-card">
          <div className="icon">📦</div>
          <div className="label">Total Stock Units</div>
          <div className="value">{totalStock._sum.quantity || 0}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>🏆 Top 5 Selling Items</h2>
          </div>
          <div style={{ padding: 20 }}>
            {topItemsWithNames.length === 0 ? (
              <p style={{ color: "#94a3b8", textAlign: "center", padding: 20 }}>No sales data yet</p>
            ) : (
              topItemsWithNames.map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <span style={{
                    width: 28, height: 28, borderRadius: "50%", background: "var(--primary)",
                    color: "white", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 600, flexShrink: 0,
                  }}>{i + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{item.quantity} units sold</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>📊 Inventory Summary</h2>
          </div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Total Items in System", value: totalItems, icon: "💊" },
              { label: "Monthly Transactions", value: monthSales._count, icon: "🧾" },
              { label: "Total Units in Stock", value: totalStock._sum.quantity || 0, icon: "📦" },
            ].map((row, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: "#f8fafc", borderRadius: 8 }}>
                <span style={{ fontSize: 14, color: "#374151" }}>{row.icon} {row.label}</span>
                <span style={{ fontWeight: 700, color: "var(--primary)", fontSize: 16 }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

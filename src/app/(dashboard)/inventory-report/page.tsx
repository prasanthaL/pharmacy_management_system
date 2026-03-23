import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";

export default async function InventoryReportPage() {
  const tenantId = await getTenantId();

  const [items, categories, totalStock, lowStockItems] = await Promise.all([
    db.item.findMany({
      where: { tenantId },
      include: {
        category: true,
        stocks: { where: { tenantId } },
      },
      orderBy: { name: "asc" },
    }),
    db.category.count({ where: { tenantId } }),
    db.stock.aggregate({ where: { tenantId }, _sum: { quantity: true } }),
    db.item.findMany({
      where: { tenantId },
      select: { minStock: true, stocks: { select: { quantity: true } } },
    }),
  ]);

  const lowCount = lowStockItems.filter(
    (item: { minStock: number; stocks: { quantity: number }[] }) => item.stocks.reduce((s: number, st: { quantity: number }) => s + st.quantity, 0) <= item.minStock
  ).length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventory Report</h1>
      </div>

      {/* Summary stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="icon">💊</div>
          <div className="label">Total Items</div>
          <div className="value">{items.length}</div>
        </div>
        <div className="stat-card">
          <div className="icon">🏷️</div>
          <div className="label">Categories</div>
          <div className="value">{categories}</div>
        </div>
        <div className="stat-card">
          <div className="icon">📦</div>
          <div className="label">Total Stock Units</div>
          <div className="value">{totalStock._sum.quantity || 0}</div>
        </div>
        <div className="stat-card" style={{ borderTopColor: "#ef4444" }}>
          <div className="icon" style={{ background: "#ef4444" }}>⚠️</div>
          <div className="label">Low Stock Items</div>
          <div className="value">{lowCount}</div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>📦 Inventory Breakdown</h2>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>ITEM NAME</th>
              <th>CATEGORY</th>
              <th>UNIT PRICE</th>
              <th>IN STOCK</th>
              <th>MIN STOCK</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  No items found
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const qty = item.stocks.reduce((s: number, st: { quantity: number }) => s + st.quantity, 0);
                const isLow = qty <= item.minStock;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 500 }}>{item.name}</td>
                    <td>{item.category.name}</td>
                    <td>Rs. {item.unitPrice.toFixed(2)}</td>
                    <td style={{ fontWeight: 600 }}>{qty}</td>
                    <td>{item.minStock}</td>
                    <td>
                      <span className={`badge ${isLow ? "badge-danger" : "badge-success"}`}>
                        {isLow ? "Low Stock" : "In Stock"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

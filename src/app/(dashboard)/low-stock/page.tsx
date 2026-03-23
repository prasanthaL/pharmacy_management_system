import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";

export default async function LowStockPage() {
  const tenantId = await getTenantId();

  const items = await db.item.findMany({
    where: { tenantId },
    include: {
      category: true,
      stocks: { select: { quantity: true } },
    },
  });

  const lowStockItems = items
    .map((item) => ({
      ...item,
      totalStock: item.stocks.reduce((sum, s) => sum + s.quantity, 0),
    }))
    .filter((item) => item.totalStock <= item.minStock)
    .sort((a, b) => a.totalStock - b.totalStock);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Low Stock Items</h1>
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Item Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Current Stock</th>
              <th>Min Stock</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {lowStockItems.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  ✅ All items are well-stocked
                </td>
              </tr>
            ) : (
              lowStockItems.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 500 }}>{item.name}</td>
                  <td>{item.brand || "-"}</td>
                  <td>{item.category.name}</td>
                  <td>
                    <span className={`badge ${item.totalStock === 0 ? "badge-danger" : "badge-warning"}`}>
                      {item.totalStock}
                    </span>
                  </td>
                  <td>{item.minStock}</td>
                  <td>
                    <span className={`badge ${item.totalStock === 0 ? "badge-danger" : "badge-warning"}`}>
                      {item.totalStock === 0 ? "Out of Stock" : "Low Stock"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

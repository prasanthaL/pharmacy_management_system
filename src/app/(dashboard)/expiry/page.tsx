import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";

export default async function ExpiryPage() {
  const tenantId = await getTenantId();
  const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const expiringStocks = await db.stock.findMany({
    where: {
      tenantId,
      expireDate: { not: null, lte: thirtyDays },
    },
    include: { item: true, supplier: true },
    orderBy: { expireDate: "asc" },
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expiry Monitoring</h1>
      </div>

      <div className="card">
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Barcode</th>
                <th>Quantity</th>
                <th>Expire Date</th>
                <th>Days Left</th>
                <th>Supplier</th>
              </tr>
            </thead>
            <tbody>
              {expiringStocks.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                    ✅ No items expiring within 30 days
                  </td>
                </tr>
              ) : (
                expiringStocks.map((s) => {
                  const daysLeft = s.expireDate
                    ? Math.ceil((new Date(s.expireDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                    : 0;
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.item.name}</td>
                      <td>{s.barcode || "-"}</td>
                      <td>{s.quantity}</td>
                      <td>{s.expireDate ? new Date(s.expireDate).toLocaleDateString() : "-"}</td>
                      <td>
                        <span className={`badge ${daysLeft <= 7 ? "badge-danger" : "badge-warning"}`}>
                          {daysLeft <= 0 ? "Expired" : `${daysLeft} days`}
                        </span>
                      </td>
                      <td>{s.supplier?.name || "-"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

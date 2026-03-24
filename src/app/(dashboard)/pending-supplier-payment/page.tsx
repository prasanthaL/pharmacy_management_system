import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";

export default async function PendingSupplierPaymentPage() {
  const tenantId = await getTenantId();

  // Stocks marked as creditSale (supplier credit)
  const stocks = await db.stock.findMany({
    where: { tenantId, creditSale: true },
    include: { supplier: true, item: true },
    orderBy: { purchaseDate: "desc" },
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Supplier Payment</h1>
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>SUPPLIER</th>
              <th>ITEM</th>
              <th>PURCHASE DATE</th>
              <th>DUE AMOUNT</th>
              <th>DUE DATE</th>
            </tr>
          </thead>
          <tbody>
            {stocks.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  No pending supplier payments found
                </td>
              </tr>
            ) : (
              stocks.map((s: any) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500 }}>{s.supplier?.name || "—"}</td>
                  <td>{s.item?.name || "—"}</td>
                  <td>{new Date(s.purchaseDate).toLocaleDateString()}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: "#ef4444" }}>LKR {s.dueAmount.toFixed(2)}</span>
                  </td>
                  <td>
                    {s.dueDate ? new Date(s.dueDate).toLocaleDateString() : "—"}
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

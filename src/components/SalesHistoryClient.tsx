"use client";

import { useState } from "react";

type SaleItem = {
  id: string;
  quantity: number;
  unitPrice: number;
  total: number;
  item: { name: string };
};

type Sale = {
  id: string;
  invoiceNo: string;
  totalAmount: number;
  discount: number;
  netAmount: number;
  paidAmount: number;
  status: string;
  dueAmount: number;
  dueDate: any;
  createdAt: Date;
  customer: { name: string } | null;
  saleItems: SaleItem[];
};

export default function SalesHistoryClient({ initialSales }: { initialSales: any[] }) {
  const [sales, setSales] = useState<Sale[]>(initialSales);
  const [search, setSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [page, setPage] = useState(1);
  const rowsPerPage = 10;

  const filtered = sales.filter(s => 
    s.invoiceNo.toLowerCase().includes(search.toLowerCase()) || 
    s.customer?.name.toLowerCase().includes(search.toLowerCase())
  );

  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const totalPages = Math.ceil(filtered.length / rowsPerPage);

  const formatDate = (d: any) => new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sales History</h1>
        <div style={{ display: "flex", gap: 12 }}>
            <div className="search-bar" style={{ width: 300 }}>
                <span>🔍</span>
                <input 
                    type="text" 
                    placeholder="Search Invoice or Customer..." 
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
            </div>
        </div>
      </div>

      <div className="card">
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Discount</th>
                <th>Net</th>
                <th>Paid</th>
                <th>Status</th>
                <th>Date</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>No records found</td></tr>
              ) : (
                paginated.map(sale => (
                  <tr key={sale.id}>
                    <td style={{ fontWeight: 600, color: "var(--primary)" }}>{sale.invoiceNo}</td>
                    <td>{sale.customer?.name || "Walk-in"}</td>
                    <td>LKR {sale.totalAmount.toFixed(2)}</td>
                    <td>LKR {sale.discount.toFixed(2)}</td>
                    <td style={{ fontWeight: 600 }}>LKR {sale.netAmount.toFixed(2)}</td>
                    <td>LKR {sale.paidAmount.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${sale.status === 'PAID' ? 'badge-success' : sale.status === 'PARTIAL' ? 'badge-warning' : 'badge-danger'}`}>
                        {sale.status}
                      </span>
                    </td>
                    <td>{formatDate(sale.createdAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button className="btn btn-sm btn-outline" onClick={() => setSelectedSale(sale)}>View Details</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ padding: 20, borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end" }}>
            <div className="pagination">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
              <button className="active">{page}</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>›</button>
            </div>
          </div>
        )}
      </div>

      {selectedSale && (
        <div className="modal-overlay" onClick={() => setSelectedSale(null)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Invoice Details: {selectedSale.invoiceNo}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setSelectedSale(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: 24 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
                <div>
                  <div style={{ fontSize: 12, color: "#64748b", textTransform: "uppercase" }}>Customer</div>
                  <div style={{ fontWeight: 600 }}>{selectedSale.customer?.name || "Walk-in Customer"}</div>
                </div>
                <div>
                    <div style={{ fontSize: 12, color: "#64748b", textTransform: "uppercase" }}>Date</div>
                    <div style={{ fontWeight: 600 }}>{formatDate(selectedSale.createdAt)}</div>
                </div>
                {selectedSale.dueDate && (
                  <div>
                    <div style={{ fontSize: 12, color: "#ef4444", textTransform: "uppercase" }}>Due Date</div>
                    <div style={{ fontWeight: 600, color: "#ef4444" }}>{new Date(selectedSale.dueDate).toLocaleDateString("en-GB")}</div>
                  </div>
                )}
                {selectedSale.dueAmount > 0 && (
                  <div>
                    <div style={{ fontSize: 12, color: "#ef4444", textTransform: "uppercase" }}>Due Amount</div>
                    <div style={{ fontWeight: 600, color: "#ef4444" }}>LKR {selectedSale.dueAmount.toFixed(2)}</div>
                  </div>
                )}
              </div>

              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                    <tr>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontSize: 12 }}>Item</th>
                      <th style={{ padding: "10px 12px", textAlign: "center", fontSize: 12 }}>Qty</th>
                      <th style={{ padding: "10px 12px", textAlign: "right", fontSize: 12 }}>Price</th>
                      <th style={{ padding: "10px 12px", textAlign: "right", fontSize: 12 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSale.saleItems.map(item => (
                      <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 12px", fontSize: 14 }}>{item.item.name}</td>
                        <td style={{ padding: "10px 12px", textAlign: "center", fontSize: 14 }}>{item.quantity}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontSize: 14 }}>LKR {item.unitPrice.toFixed(2)}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontSize: 14, fontWeight: 500 }}>LKR {item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 20, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", width: 200 }}>
                    <span style={{ color: "#64748b" }}>Subtotal:</span>
                    <span style={{ fontWeight: 500 }}>LKR {selectedSale.totalAmount.toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", width: 200 }}>
                    <span style={{ color: "#64748b" }}>Discount:</span>
                    <span style={{ fontWeight: 500, color: "#ef4444" }}>- LKR {selectedSale.discount.toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", width: 200, paddingTop: 8, borderTop: "1px solid #e2e8f0" }}>
                    <span style={{ fontWeight: 700 }}>Total:</span>
                    <span style={{ fontWeight: 700, color: "var(--primary)", fontSize: 18 }}>LKR {selectedSale.netAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
                <button className="btn btn-primary" onClick={() => window.print()}>Print Receipt</button>
                <button className="btn btn-outline" onClick={() => setSelectedSale(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

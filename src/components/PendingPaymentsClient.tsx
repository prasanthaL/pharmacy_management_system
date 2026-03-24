"use client";

import { useState } from "react";

type Payment = {
  id: string;
  customer: string;
  saleDate: string;
  dueAmount: number;
  dueDate: string | null;
  status: string;
  invoiceNo: string;
};

export default function PendingPaymentsClient({ payments }: { payments: Payment[] }) {
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const filtered = payments.filter((p) =>
    p.customer.toLowerCase().includes(search.toLowerCase()) ||
    p.invoiceNo.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);
  const start = filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1;
  const end = Math.min(page * rowsPerPage, filtered.length);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Sales Payment</h1>
      </div>

      {/* Search */}
      <div className="search-bar" style={{ marginBottom: 16, maxWidth: "100%" }}>
        <span style={{ color: "#94a3b8" }}>🔍</span>
        <input
          placeholder="Search pending payments..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>CUSTOMER</th>
              <th>SALE DATE</th>
              <th>DUE AMOUNT</th>
              <th>DUE DATE</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  No pending payments found
                </td>
              </tr>
            ) : (
              paginated.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 500 }}>{p.customer}</td>
                  <td>{new Date(p.saleDate).toLocaleDateString()}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: "#ef4444" }}>Rs. {p.dueAmount.toFixed(2)}</span>
                  </td>
                  <td>
                    {p.dueDate ? new Date(p.dueDate).toLocaleDateString() : "—"}
                  </td>
                  <td>
                    <span className={`badge ${p.status === "PARTIAL" ? "badge-warning" : "badge-danger"}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderTop: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b" }}>
            <span>Rows</span>
            <select
              value={rowsPerPage}
              onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }}
              style={{ padding: "4px 8px", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 13, outline: "none", fontFamily: "Inter, sans-serif" }}
            >
              {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <span style={{ fontSize: 13, color: "#64748b" }}>
            Showing {start} to {end} of {filtered.length} entries
          </span>
          <div style={{ display: "flex", gap: 4 }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid #e2e8f0", background: "white", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: 14, color: "#374151" }}
            >‹</button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{ width: 30, height: 30, borderRadius: 6, border: "1px solid #e2e8f0", background: "white", cursor: page === totalPages ? "not-allowed" : "pointer", fontSize: 14, color: "#374151" }}
            >›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

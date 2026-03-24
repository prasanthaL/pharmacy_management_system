"use client";

import { useState, useTransition } from "react";
import { createCustomer, updateCustomer, deleteCustomer } from "@/actions/customer";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  _count: { sales: number };
};

export default function CustomerClient({ initialCustomers }: { initialCustomers: Customer[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Customer | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();
  const rowsPerPage = 10;

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );
  
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  async function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = editItem
        ? await updateCustomer(editItem.id, formData)
        : await createCustomer(formData);
      if (result?.error) setError(result.error);
      else {
        setShowModal(false);
        window.location.reload();
      }
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this customer?")) return;
    startTransition(async () => {
      const result = await deleteCustomer(id);
      if (result?.error) alert(result.error);
      else setCustomers((prev) => prev.filter((c) => c.id !== id));
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setError(""); setShowModal(true); }}>
          <span>+</span> Add Customer
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <div className="search-bar">
            <span>🔍</span>
            <input type="text" placeholder="Search customers..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>Sales Count</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>No customers found</td></tr>
              ) : (
                paginated.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600, color: "var(--primary)" }}>{c.name}</td>
                    <td>{c.phone || "-"}</td>
                    <td style={{ color: "var(--primary)" }}>{c.email || "-"}</td>
                    <td>{c.address || "-"}</td>
                    <td><span className="badge badge-info">{c._count.sales}</span></td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                        <button className="btn btn-sm btn-outline btn-icon" onClick={() => { setEditItem(c); setError(""); setShowModal(true); }}>✏️</button>
                        <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(c.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "12px 20px", borderTop: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "#64748b" }}>
            Showing {filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} entries
          </span>
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            <button className="active">{page}</button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>›</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? "Edit Customer" : "Add Customer"}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form action={handleSubmit}>
              <div className="modal-body">
                {error && <div className="error-msg">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input className="form-input" name="name" defaultValue={editItem?.name || ""} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" name="phone" defaultValue={editItem?.phone || ""} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" name="email" defaultValue={editItem?.email || ""} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" name="address" defaultValue={editItem?.address || ""} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isPending}>
                  {isPending ? "Saving..." : editItem ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

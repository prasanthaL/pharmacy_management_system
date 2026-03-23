"use client";

import { useState, useTransition } from "react";
import { createSupplier, updateSupplier, deleteSupplier } from "@/actions/supplier";

type Supplier = {
  id: string; name: string; contactPerson: string | null;
  phone: string | null; email: string | null; address: string | null; creditLimit: number;
};

export default function SupplierClient({ initialSuppliers }: { initialSuppliers: Supplier[] }) {
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Supplier | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();
  const rowsPerPage = 5;

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.contactPerson?.toLowerCase().includes(search.toLowerCase()) ||
      s.phone?.includes(search)
  );
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  async function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = editItem
        ? await updateSupplier(editItem.id, formData)
        : await createSupplier(formData);
      if (result?.error) setError(result.error);
      else {
        setShowModal(false);
        window.location.reload();
      }
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this supplier?")) return;
    startTransition(async () => {
      const result = await deleteSupplier(id);
      if (result?.error) alert(result.error);
      else setSuppliers((prev) => prev.filter((s) => s.id !== id));
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Suppliers</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setError(""); setShowModal(true); }}>
          <span>+</span> Add Supplier
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <div className="search-bar">
            <span>🔍</span>
            <input type="text" placeholder="Search suppliers..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Supplier Name</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Address</th>
                <th>Credit Limit</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>No suppliers found</td></tr>
              ) : (
                paginated.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600, color: "var(--primary)" }}>{s.name}</td>
                    <td>{s.contactPerson || "-"}</td>
                    <td>{s.phone || "-"}</td>
                    <td style={{ color: "var(--primary)" }}>{s.email || "-"}</td>
                    <td>{s.address || "-"}</td>
                    <td>Rs. {s.creditLimit.toFixed(0)}</td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                        <button className="btn btn-sm btn-outline btn-icon" onClick={() => { setEditItem(s); setError(""); setShowModal(true); }}>✏️</button>
                        <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(s.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "12px 20px", borderTop: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "#64748b" }}>
            Showing {filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} entries
          </span>
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
              <button key={i + 1} className={page === i + 1 ? "active" : ""} onClick={() => setPage(i + 1)}>{i + 1}</button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>›</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? "Edit Supplier" : "Add Supplier"}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form action={handleSubmit}>
              <div className="modal-body">
                {error && <div className="error-msg">{error}</div>}
                <div className="grid-2">
                  <div className="form-group" style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Supplier Name *</label>
                    <input className="form-input" name="name" defaultValue={editItem?.name || ""} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input" name="contactPerson" defaultValue={editItem?.contactPerson || ""} />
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
                    <label className="form-label">Credit Limit (Rs.)</label>
                    <input className="form-input" type="number" name="creditLimit" defaultValue={editItem?.creditLimit || 0} />
                  </div>
                  <div className="form-group" style={{ gridColumn: "span 2" }}>
                    <label className="form-label">Address</label>
                    <input className="form-input" name="address" defaultValue={editItem?.address || ""} />
                  </div>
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

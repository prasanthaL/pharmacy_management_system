"use client";

import { useState, useTransition } from "react";
import { createItem, updateItem, deleteItem } from "@/actions/item";

type Category = { id: string; name: string };
type Item = {
  id: string; name: string; brand: string | null; dosage: string | null;
  description: string | null; purchasePrice: number; unitPrice: number;
  unitsPerBox: number; unitsPerStrip: number; itemType: string | null; minStock: number; categoryId: string;
  category: Category;
};

export default function ItemsClient({
  initialItems,
  categories,
}: {
  initialItems: Item[];
  categories: Category[];
}) {
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Item | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [selectedType, setSelectedType] = useState("TABLET");
  const [isPending, startTransition] = useTransition();
  const rowsPerPage = 5;

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.brand?.toLowerCase().includes(search.toLowerCase())
  );
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  async function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = editItem
        ? await updateItem(editItem.id, formData)
        : await createItem(formData);
      if (result?.error) setError(result.error);
      else {
        setShowModal(false);
        // Reload page to get fresh data
        window.location.reload();
      }
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this item?")) return;
    startTransition(async () => {
      const result = await deleteItem(id);
      if (result?.error) alert(result.error);
      else setItems((prev) => prev.filter((i) => i.id !== id));
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Items</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setSelectedType("TABLET"); setError(""); setShowModal(true); }}>
          <span>+</span> Add Item
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <div className="search-bar">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search items..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Brand</th>
                <th>Dosage</th>
                <th>Description</th>
                <th>Category</th>
                <th>Purchase Price</th>
                <th>Unit Price</th>
                <th>Units/Box</th>
                <th>Units/Strip</th>
                <th>Min Stock</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>No items found</td></tr>
              ) : (
                paginated.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 500 }}>{item.name}</td>
                    <td>{item.brand || "-"}</td>
                    <td>{item.dosage || "-"}</td>
                    <td>{item.description || "-"}</td>
                    <td><span className="badge badge-info">{item.category.name}</span></td>
                    <td>Rs. {item.purchasePrice.toFixed(2)}</td>
                    <td>Rs. {item.unitPrice.toFixed(2)}</td>
                    <td>{item.unitsPerBox}</td>
                    <td>{item.unitsPerStrip}</td>
                    <td>{item.minStock}</td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                        <button className="btn btn-sm btn-outline btn-icon" onClick={() => { setEditItem(item); setSelectedType(item.itemType || "TABLET"); setError(""); setShowModal(true); }}>✏️</button>
                        <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(item.id)}>🗑️</button>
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

      {/* Modal */}
      {showModal && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div
            className="modal"
            style={{ maxWidth: 650, width: "90%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>{editItem ? "Edit Item" : "Add Item"}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form action={handleSubmit}>
              <div className="modal-body" style={{ maxHeight: "65vh", overflowY: "auto" }}>
                {error && <div className="error-msg">{error}</div>}
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Item Name *</label>
                    <input className="form-input" name="name" defaultValue={editItem?.name || ""} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Brand</label>
                    <input className="form-input" name="brand" defaultValue={editItem?.brand || ""} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dosage</label>
                    <input className="form-input" name="dosage" defaultValue={editItem?.dosage || ""} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select className="form-input form-select" name="categoryId" defaultValue={editItem?.categoryId || ""} required>
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                       <div className="form-group">
                    <label className="form-label">Item Type *</label>
                    <select 
                      className="form-input form-select" 
                      name="itemType" 
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      required
                    >
                      <option value="TABLET">Tablet / Capsule</option>
                      <option value="SYRUP">Syrup / Suspension</option>
                      <option value="INJECTION">Injection / Vial</option>
                      <option value="OINTMENT">Ointment / Cream</option>
                      <option value="UNIT">Other (Single Unit)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purchase Price (Rs.)</label>
                    <input className="form-input" type="number" step="0.01" name="purchasePrice" defaultValue={editItem?.purchasePrice || ""} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit Price (Rs.)</label>
                    <input className="form-input" type="number" step="0.01" name="unitPrice" defaultValue={editItem?.unitPrice || ""} />
                  </div>
             
                  {selectedType === "TABLET" && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Units per Box</label>
                        <input className="form-input" type="number" name="unitsPerBox" defaultValue={editItem?.unitsPerBox || 1} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Units per Strip</label>
                        <input className="form-input" type="number" name="unitsPerStrip" defaultValue={editItem?.unitsPerStrip || 1} />
                      </div>
                    </>
                  )}
                  {selectedType !== "TABLET" && (
                    <>
                      <input type="hidden" name="unitsPerBox" value="1" />
                      <input type="hidden" name="unitsPerStrip" value="1" />
                    </>
                  )}
                  <div className="form-group">
                    <label className="form-label">Min Stock</label>
                    <input className="form-input" type="number" name="minStock" defaultValue={editItem?.minStock || 10} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input className="form-input" name="description" defaultValue={editItem?.description || ""} />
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

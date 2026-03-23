"use client";

import { useState, useTransition } from "react";
import { createCategory, updateCategory, deleteCategory } from "@/actions/category";

type Category = { id: string; name: string };

export default function CategoryClient({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Category | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();
  const rowsPerPage = 5;

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  function openAdd() {
    setEditItem(null);
    setError("");
    setShowModal(true);
  }

  function openEdit(cat: Category) {
    setEditItem(cat);
    setError("");
    setShowModal(true);
  }

  async function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = editItem
        ? await updateCategory(editItem.id, formData)
        : await createCategory(formData);

      if (result?.error) {
        setError(result.error);
      } else {
        const name = (formData.get("name") as string).toUpperCase();
        if (editItem) {
          setCategories((prev) =>
            prev.map((c) => (c.id === editItem.id ? { ...c, name } : c))
          );
        } else {
          setCategories((prev) => [...prev, { id: Date.now().toString(), name }]);
        }
        setShowModal(false);
      }
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category?")) return;
    startTransition(async () => {
      const result = await deleteCategory(id);
      if (result?.error) alert(result.error);
      else setCategories((prev) => prev.filter((c) => c.id !== id));
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Category</h1>
        <button className="btn btn-primary" onClick={openAdd}>
          <span>+</span> Add Category
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <div className="search-bar">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search categories..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Category Name</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr><td colSpan={2} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>No categories found</td></tr>
            ) : (
              paginated.map((cat) => (
                <tr key={cat.id}>
                  <td style={{ fontWeight: 500 }}>{cat.name}</td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                      <button className="btn btn-sm btn-outline btn-icon" onClick={() => openEdit(cat)} title="Edit">✏️</button>
                      <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(cat.id)} title="Delete">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div style={{ padding: "12px 20px", borderTop: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: "#64748b" }}>
            Showing {filtered.length === 0 ? 0 : (page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, filtered.length)} of {filtered.length} entries
          </span>
          <div className="pagination">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i + 1} className={page === i + 1 ? "active" : ""} onClick={() => setPage(i + 1)}>
                {i + 1}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? "Edit Category" : "Add Category"}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form action={handleSubmit}>
              <div className="modal-body">
                {error && <div className="error-msg">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Category Name</label>
                  <input
                    className="form-input"
                    name="name"
                    defaultValue={editItem?.name || ""}
                    placeholder="e.g. ANTACIDS"
                    required
                  />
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

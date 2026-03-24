"use client";

import { useState, useTransition } from "react";
import { createStock, updateStock, deleteStock } from "@/actions/stock";

type Item = { id: string; name: string; unitsPerBox: number; unitsPerStrip: number; itemType: string | null };
type Supplier = { id: string; name: string };
type Stock = {
  id: string; barcode: string | null; productCode: string | null;
  quantity: number; purchaseDate: Date; expireDate: Date | null;
  creditSale: boolean;
  dueDate: Date | null;
  dueAmount: number;
  item: Item;
  supplier: Supplier | null;
  unitsPerBox?: number;
  unitsPerStrip?: number;
};

export default function StockClient({
  initialStocks, items, suppliers, stats
}: {
  initialStocks: Stock[];
  items: Item[];
  suppliers: Supplier[];
  stats: { totalValue: number; totalCount: number; uniqueProducts: number; expiringSoon: number };
}) {
  const [stocks, setStocks] = useState(initialStocks);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Stock | null>(null);
  const [isCredit, setIsCredit] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [isPending, startTransition] = useTransition();
  const rowsPerPage = 5;

  const filtered = stocks.filter(
    (s) =>
      s.item.name.toLowerCase().includes(search.toLowerCase()) ||
      s.barcode?.toLowerCase().includes(search.toLowerCase())
  );
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const formatDate = (d: Date | null) =>
    d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";

  const formatQuantity = (total: number, perBox: number, perStrip: number, type?: string | null) => {
    if (type && type !== "TABLET") {
      const label = type === "SYRUP" ? "Bottle" : type === "INJECTION" ? "Vial" : type === "OINTMENT" ? "Tube" : "Unit";
      return `${total} ${label}${total !== 1 ? "s" : ""}`;
    }

    const boxes = Math.floor(total / perBox);
    const leftAfterBoxes = total % perBox;
    const strips = Math.floor(leftAfterBoxes / perStrip);
    const tablets = leftAfterBoxes % perStrip;

    const parts = [];
    if (boxes > 0) parts.push(`${boxes} Box${boxes > 1 ? "es" : ""}`);
    if (strips > 0) parts.push(`${strips} Strip${strips > 1 ? "s" : ""}`);
    if (tablets > 0) parts.push(`${tablets} Tab${tablets > 1 ? "s" : ""}`);
    
    return parts.length > 0 ? parts.join(", ") : "0 Tabs";
  };

  async function handleSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = editItem
        ? await updateStock(editItem.id, formData)
        : await createStock(formData);
      if (result?.error) setError(result.error);
      else { setShowModal(false); window.location.reload(); }
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this stock entry?")) return;
    startTransition(async () => {
      const result = await deleteStock(id);
      if (result?.error) alert(result.error);
      else setStocks((prev) => prev.filter((s) => s.id !== id));
    });
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stock</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setSelectedItemId(""); setIsCredit(false); setError(""); setShowModal(true); }}>
          <span>+</span> Add Stock
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card" style={{ borderTop: "4px solid var(--primary)" }}>
          <div className="label">Total Stock Value</div>
          <div className="value">LKR {stats.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="stat-card" style={{ borderTop: "4px solid #3b82f6" }}>
          <div className="label">Total Units</div>
          <div className="value">{stats.totalCount.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ borderTop: "4px solid #f59e0b" }}>
          <div className="label">Unique Products</div>
          <div className="value">{stats.uniqueProducts}</div>
        </div>
        <div className="stat-card" style={{ borderTop: "4px solid #ef4444" }}>
          <div className="label">Expiring (30 Days)</div>
          <div className="value">{stats.expiringSoon}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <div className="search-bar">
            <span>🔍</span>
            <input type="text" placeholder="Search by Item or Barcode..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Barcode</th>
                <th>Product Code</th>
                <th>Quantity</th>
                <th>Purchase Date</th>
                <th>Expire Date</th>
                <th>Credit Sale</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>No stock entries found</td></tr>
              ) : (
                paginated.map((s) => {
                  const isExpiring = s.expireDate
                    ? new Date(s.expireDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                    : false;
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.item.name}</td>
                      <td>{s.barcode || "-"}</td>
                      <td>{s.productCode || "-"}</td>
                      <td>
                        <span className={`badge ${s.quantity <= 10 ? "badge-danger" : "badge-success"}`}>
                          {formatQuantity(s.quantity, s.item.unitsPerBox, s.item.unitsPerStrip, s.item.itemType)}
                        </span>
                      </td>
                      <td>{formatDate(s.purchaseDate)}</td>
                      <td>
                        <span className={isExpiring && s.expireDate ? "badge badge-warning" : ""}>
                          {formatDate(s.expireDate)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${s.creditSale ? "badge-warning" : "badge-success"}`}>
                          {s.creditSale ? "Yes" : "No"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                          <button className="btn btn-sm btn-outline btn-icon" onClick={() => { 
                            setEditItem(s); 
                            setSelectedItemId(s.item.id);
                            setIsCredit(s.creditSale);
                            setError(""); 
                            setShowModal(true); 
                          }}>✏️</button>
                          <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(s.id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
              <h2>{editItem ? "Edit Stock" : "Add Stock"}</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form action={handleSubmit}>
              <div className="modal-body">
                {error && <div className="error-msg">{error}</div>}
                <div className="grid-2">
                  {!editItem && (
                    <div className="form-group" style={{ gridColumn: "span 2" }}>
                      <label className="form-label">Item *</label>
                      <select 
                        className="form-input form-select" 
                        name="itemId" 
                        required 
                        value={selectedItemId}
                        onChange={(e) => setSelectedItemId(e.target.value)}
                      >
                        <option value="">Select Item</option>
                        {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="form-group">
                    <label className="form-label">Supplier</label>
                    <select className="form-input form-select" name="supplierId" defaultValue={editItem?.supplier?.id || ""}>
                      <option value="">Select Supplier</option>
                      {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: "span 2" }}>
                    {(() => {
                      const itm = editItem?.item || items.find(i => i.id === selectedItemId);
                      if (itm && itm.itemType !== "TABLET") {
                        const qLbl = itm.itemType === "SYRUP" ? "Bottles" : itm.itemType === "INJECTION" ? "Vials" : itm.itemType === "OINTMENT" ? "Tubes" : "Units";
                        return (
                          <div className="form-group">
                            <label className="form-label">Quantity ({qLbl})</label>
                            <input className="form-input" type="number" name="tablets" defaultValue={editItem?.quantity || 0} min={0} />
                            <input type="hidden" name="boxes" value="0" />
                            <input type="hidden" name="strips" value="0" />
                          </div>
                        );
                      }
                      return (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label">Boxes</label>
                            <input className="form-input" type="number" name="boxes" 
                              defaultValue={editItem ? Math.floor(editItem.quantity / editItem.item.unitsPerBox) : 0} min={0} />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Strips</label>
                            <input className="form-input" type="number" name="strips" 
                              defaultValue={editItem ? Math.floor((editItem.quantity % editItem.item.unitsPerBox) / editItem.item.unitsPerStrip) : 0} min={0} />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Tablets</label>
                            <input className="form-input" type="number" name="tablets" 
                              defaultValue={editItem ? editItem.quantity % editItem.item.unitsPerStrip : 0} min={0} />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Barcode</label>
                    <input className="form-input" name="barcode" defaultValue={editItem?.barcode || ""} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Product Code</label>
                    <input className="form-input" name="productCode" defaultValue={editItem?.productCode || ""} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purchase Date</label>
                    <input className="form-input" type="date" name="purchaseDate"
                      defaultValue={editItem ? new Date(editItem.purchaseDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expire Date</label>
                    <input className="form-input" type="date" name="expireDate"
                      defaultValue={editItem?.expireDate ? new Date(editItem.expireDate).toISOString().split("T")[0] : ""} />
                  </div>
                   <div className="form-group" style={{ gridColumn: "span 2" }}>
                    <label className="form-label" style={{ flexDirection: "row", alignItems: "center", gap: 8, display: "flex" }}>
                      <input 
                        type="checkbox" 
                        name="creditSale" 
                        value="true" 
                        checked={isCredit}
                        onChange={(e) => setIsCredit(e.target.checked)}
                      />
                      Credit Purchase
                    </label>
                  </div>
                  {isCredit && (
                    <>
                      <div className="form-group">
                        <label className="form-label">Due Date</label>
                        <input className="form-input" type="date" name="dueDate" 
                          defaultValue={editItem?.dueDate ? new Date(editItem.dueDate).toISOString().split("T")[0] : ""} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Due Amount</label>
                        <input className="form-input" type="number" step="0.01" name="dueAmount" 
                          defaultValue={editItem?.dueAmount || 0} />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isPending}>
                  {isPending ? "Saving..." : editItem ? "Update" : "Add Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

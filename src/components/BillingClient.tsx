"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSale } from "@/actions/sales";
import { createCustomer } from "@/actions/customer";

type StockItem = {
  itemId: string;
  name: string;
  brand: string;
  unitPrice: number;
  barcode: string;
  productCode: string;
  availableQty: number;
  unitsPerBox: number;
  unitsPerStrip: number;
  stockId: string;
  itemType: string;
};

type Customer = { id: string; name: string; phone: string };

type CartItem = {
  itemId: string;
  name: string;
  qty: number;
  unitPrice: number;
  total: number;
  availableQty: number;
  unitsPerBox: number;
  unitsPerStrip: number;
  stockId: string;
  itemType: string;
};

export default function BillingClient({
  stockItems,
  customers,
}: {
  stockItems: StockItem[];
  customers: Customer[];
}) {
  const router = useRouter();
  const [localCustomers, setLocalCustomers] = useState<Customer[]>(customers);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<StockItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD" | "CREDIT">("CASH");
  const [customerId, setCustomerId] = useState<string>("");
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; invoiceNo?: string; error?: string } | null>(null);
  const [showQtyModal, setShowQtyModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [pendingItem, setPendingItem] = useState<StockItem | null>(null);
  const [modalQty, setModalQty] = useState({ boxes: 0, strips: 0, tablets: 0 });
  const [dueDate, setDueDate] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const totalAmount = cart.reduce((s, i) => s + i.total, 0);
  const netAmount = totalAmount - discount;

  function handleSearch(val: string) {
    setQuery(val);
    if (!val.trim()) { setSuggestions([]); return; }
    const lower = val.toLowerCase();
    const found = stockItems.filter(
      (s) =>
        s.barcode?.toLowerCase().includes(lower) ||
        s.productCode?.toLowerCase().includes(lower) ||
        s.name?.toLowerCase().includes(lower)
    );
    // Keep batches unique by barcode/code
    const seen = new Set<string>();
    const unique = found.filter((s) => {
      const key = `${s.itemId}-${s.barcode}-${s.productCode}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // AUTO-POPUP IF PERFECT BARCODE MATCH (for scanners)
    const perfectBarcodeMatch = unique.find(s => s.barcode?.toLowerCase() === lower);
    if (perfectBarcodeMatch && perfectBarcodeMatch.availableQty > 0) {
      openQtyModal(perfectBarcodeMatch);
      return;
    }

    setSuggestions(unique.slice(0, 10));
  }

  function openQtyModal(item: StockItem) {
    if (item.availableQty <= 0) {
      alert("This item/batch is out of stock!");
      return;
    }
    setPendingItem(item);
    setModalQty({ boxes: 0, strips: 0, tablets: 0 });
    setShowQtyModal(true);
    setSuggestions([]);
    setQuery("");
  }

  function confirmModalAdd() {
    if (!pendingItem) return;
    const totalUnits = (modalQty.boxes * pendingItem.unitsPerBox) + (modalQty.strips * pendingItem.unitsPerStrip) + modalQty.tablets;

    if (totalUnits <= 0) return;

    const existingInCart = cart.find(c => c.itemId === pendingItem.itemId);
    const cartQty = existingInCart?.qty || 0;

    if ((cartQty + totalUnits) > pendingItem.availableQty) {
      alert(`Not enough stock! You have ${pendingItem.availableQty} units available.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === pendingItem.itemId);
      if (existing) {
        const newQty = existing.qty + totalUnits;
        return prev.map((c) =>
          c.itemId === pendingItem.itemId
            ? { ...c, qty: newQty, total: newQty * c.unitPrice }
            : c
        );
      }
      return [...prev, {
        itemId: pendingItem.itemId,
        name: pendingItem.name,
        qty: totalUnits,
        unitPrice: pendingItem.unitPrice,
        total: totalUnits * pendingItem.unitPrice,
        availableQty: pendingItem.availableQty,
        unitsPerBox: pendingItem.unitsPerBox,
        unitsPerStrip: pendingItem.unitsPerStrip,
        stockId: pendingItem.stockId,
        itemType: pendingItem.itemType
      }];
    });

    setShowQtyModal(false);
    setPendingItem(null);
    inputRef.current?.focus();
  }

  function addToCart(item: StockItem) {
    openQtyModal(item);
  }

  function updateQty(itemId: string, qty: number) {
    setCart((prev) =>
      prev.map((c) => {
        if (c.itemId === itemId) {
          const newQty = Math.max(0, Math.min(qty, c.availableQty));
          if (qty > c.availableQty) alert("Maximum available stock reached (" + c.availableQty + ")");
          return { ...c, qty: newQty, total: newQty * c.unitPrice };
        }
        return c;
      }).filter(c => c.qty > 0)
    );
  }

  function removeItem(itemId: string) {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  }

  async function handleFinalize() {
    if (cart.length === 0) return;
    setLoading(true);
    setResult(null);
    try {
      const paidAmount = paymentMethod === "CREDIT" ? 0 : netAmount;
      const res = await createSale(
        cart.map((c) => ({
          itemId: c.itemId,
          quantity: c.qty,
          unitPrice: c.unitPrice,
          total: c.total,
          stockId: c.stockId
        })),
        customerId || null,
        discount,
        paidAmount,
        "",
        dueDate || undefined
      );
      setResult(res);
      if (res.success) {
        setCart([]);
        setDiscount(0);
        setCustomerId("");
        setPaymentMethod("CASH");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickAddCustomer() {
    if (!customerName.trim()) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("name", customerName);
    formData.append("phone", customerPhone);

    const res = await createCustomer(formData);
    if (res.success && res.customer) {
      const newCust = { id: res.customer.id, name: res.customer.name, phone: res.customer.phone || "" };
      setLocalCustomers([...localCustomers, newCust]);
      setCustomerId(res.customer.id);
      setShowCustomerModal(false);
      setCustomerName("");
      setCustomerPhone("");
    } else if (res.error) {
      alert(res.error);
    }
    setLoading(false);
  }

  const formatQuantity = (total: number, perBox: number, perStrip: number, type?: string) => {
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

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "calc(100vh - 60px)" }}>
      {/* Page header with back button */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Link
          href="/dashboard"
          style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            width: 32, height: 32, borderRadius: 8, border: "1px solid #e2e8f0",
            color: "#64748b", textDecoration: "none", fontSize: 16,
            background: "white",
          }}
        >
          ←
        </Link>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#1e293b" }}>Sales Billing</h1>
      </div>

      <div className="grid-2" style={{ gap: 20, flex: 1, alignItems: "flex-start" }}>
        {/* Left: Scanner + Items */}
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <div className="card" style={{ overflow: "visible" }}>
            {/* Barcode Scanner Input */}
            <div style={{ position: "relative", padding: "12px 16px", borderBottom: "1px solid #e2e8f0" }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                border: "1px solid #e2e8f0", borderRadius: 8,
                padding: "8px 12px", background: "#fafafa",
              }}>
                <span style={{ color: "#94a3b8", fontSize: 14 }}>⟳</span>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && suggestions.length > 0) addToCart(suggestions[0]);
                  }}
                  placeholder="Scan Barcode or Type Item Code"
                  style={{
                    border: "none", outline: "none", background: "transparent",
                    fontSize: 14, width: "100%", fontFamily: "Inter, sans-serif", color: "#374151",
                  }}
                />
              </div>
              {/* Suggestions dropdown */}
              {suggestions.length > 0 && (
                <div style={{
                  position: "absolute", left: 16, right: 16, top: "100%",
                  background: "white", border: "1px solid #e2e8f0",
                  borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                  zIndex: 50, overflow: "hidden",
                }}>
                  {suggestions.map((s) => (
                    <button
                      key={`${s.itemId}-${s.barcode}`}
                      onClick={() => addToCart(s)}
                      disabled={s.availableQty <= 0}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        width: "100%", padding: "10px 14px", border: "none", background: "none",
                        cursor: s.availableQty <= 0 ? "not-allowed" : "pointer", fontSize: 14, textAlign: "left",
                        borderBottom: "1px solid #f1f5f9",
                        opacity: s.availableQty <= 0 ? 0.6 : 1,
                      }}
                      onMouseEnter={(e) => { if (s.availableQty > 0) e.currentTarget.style.background = "#f8fafc"; }}
                      onMouseLeave={(e) => { if (s.availableQty > 0) e.currentTarget.style.background = "none"; }}
                    >
                      <div>
                        <div style={{ fontWeight: 500, color: "#1e293b" }}>{s.name}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>{s.barcode || s.productCode || "No Code"}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 600, color: "var(--primary)" }}>Rs. {s.unitPrice.toFixed(2)}</div>
                        <div style={{
                          fontSize: 12,
                          color: s.availableQty <= 0 ? "#ef4444" : "#64748b",
                          fontWeight: s.availableQty <= 0 ? 700 : 400
                        }}>
                          {s.availableQty <= 0 ? "Out of Stock" : `Qty: ${s.availableQty}`}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Table */}
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f8fafc" }}>
                  <th style={{ padding: "10px 16px", fontSize: 13, fontWeight: 600, color: "#64748b", textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>Item Name</th>
                  <th style={{ padding: "10px 16px", fontSize: 13, fontWeight: 600, color: "#64748b", textAlign: "center", borderBottom: "1px solid #e2e8f0" }}>Qty</th>
                  <th style={{ padding: "10px 16px", fontSize: 13, fontWeight: 600, color: "#64748b", textAlign: "right", borderBottom: "1px solid #e2e8f0" }}>Price / Unit</th>
                  <th style={{ padding: "10px 16px", fontSize: 13, fontWeight: 600, color: "#64748b", textAlign: "right", borderBottom: "1px solid #e2e8f0" }}>Total</th>
                  <th style={{ padding: "10px 8px", fontSize: 13, fontWeight: 600, color: "#64748b", textAlign: "center", borderBottom: "1px solid #e2e8f0" }}></th>
                </tr>
              </thead>
              <tbody>
                {cart.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#94a3b8", padding: "40px 0", fontSize: 14 }}>
                      No items added. Scan a barcode to add items.
                    </td>
                  </tr>
                ) : (
                  cart.map((item) => (
                    <tr key={item.itemId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", fontSize: 14, color: "#1e293b", fontWeight: 500 }}>{item.name}</td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--primary)" }}>
                            {formatQuantity(item.qty, item.unitsPerBox, item.unitsPerStrip, item.itemType)}
                          </span>
                          <button
                            onClick={() => openQtyModal({
                              itemId: item.itemId, name: item.name, brand: "", unitPrice: item.unitPrice,
                              barcode: "", productCode: "", availableQty: item.availableQty,
                              unitsPerBox: item.unitsPerBox, unitsPerStrip: item.unitsPerStrip,
                              stockId: item.stockId, itemType: item.itemType
                            })}
                            style={{
                              background: "#f1f5f9", border: "none", borderRadius: 4,
                              padding: "2px 6px", fontSize: 11, cursor: "pointer", color: "#64748b"
                            }}
                          >Edit</button>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 14, color: "#374151", textAlign: "right" }}>Rs. {item.unitPrice.toFixed(2)}</td>
                      <td style={{ padding: "12px 16px", fontSize: 14, fontWeight: 600, color: "#1e293b", textAlign: "right" }}>Rs. {item.total.toFixed(2)}</td>

                      <td style={{ padding: "12px 8px", textAlign: "center" }}>
                        <button
                          onClick={() => removeItem(item.itemId)}
                          style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "#fef2f2", color: "#ef4444", cursor: "pointer", fontSize: 14, display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                        >×</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Billing Summary */}
        <div>
          <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#1e293b" }}>Billing Summary</h2>

            {/* Customer Select */}
            <div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>Customer (optional)</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="form-input form-select"
                    style={{ fontSize: 13 }}
                  >
                    <option value="">Walk-in Customer</option>
                    {localCustomers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ""}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => setShowCustomerModal(true)}
                  style={{
                    padding: "8px 10px", height: 38, borderRadius: 8, border: "1px solid #e2e8f0",
                    background: "white", cursor: "pointer", fontSize: 18, color: "var(--primary)"
                  }}
                  title="Add New Customer"
                >+</button>
              </div>
            </div>

            {/* Totals */}
            <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#64748b" }}>
                <span>Subtotal</span>
                <span>Rs. {totalAmount.toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "#64748b" }}>
                <span>Discount</span>
                <input
                  type="number"
                  min={0}
                  max={totalAmount}
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, Math.min(parseFloat(e.target.value) || 0, totalAmount)))}
                  style={{
                    width: 80, padding: "3px 8px", border: "1px solid #e2e8f0", borderRadius: 6,
                    fontSize: 13, textAlign: "right", outline: "none", fontFamily: "Inter, sans-serif",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 700, color: "#1e293b", borderTop: "1px solid #e2e8f0", paddingTop: 8 }}>
                <span>Total</span>
                <span style={{ color: "var(--primary)" }}>Rs {netAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 8 }}>Payment Method</label>
              <div style={{ display: "flex", gap: 8 }}>
                {(["CASH", "CARD", "CREDIT"] as const).map((method) => (
                  <button
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    style={{
                      flex: 1, padding: "8px 4px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer",
                      border: paymentMethod === method ? "2px solid var(--primary)" : "1px solid #e2e8f0",
                      background: paymentMethod === method ? "var(--primary-light)" : "white",
                      color: paymentMethod === method ? "var(--primary)" : "#64748b",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
                    }}
                  >
                    <span style={{ fontSize: 14 }}>{method === "CASH" ? "💵" : method === "CARD" ? "💳" : "👤"}</span>
                    <span>{method === "CASH" ? "Cash" : method === "CARD" ? "Card" : "Credit"}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Due Date (only for Credit) */}
            {paymentMethod === "CREDIT" && (
              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 500, color: "#64748b", display: "block", marginBottom: 4 }}>Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="form-input"
                  min={new Date().toISOString().split("T")[0]}
                  style={{ fontSize: 13, height: 38 }}
                />
              </div>
            )}

            {/* Result feedback */}
            {result?.success && (
              <div style={{ background: "#d1fae5", color: "#065f46", borderRadius: 8, padding: "10px 14px", fontSize: 13 }}>
                ✅ Sale saved! Invoice: <strong>{result.invoiceNo}</strong>
              </div>
            )}
            {result?.error && (
              <div style={{ background: "#fef2f2", color: "#b91c1c", borderRadius: 8, padding: "10px 14px", fontSize: 13 }}>
                ❌ {result.error}
              </div>
            )}

            {/* Finalize Button */}
            <button
              onClick={handleFinalize}
              disabled={cart.length === 0 || loading}
              style={{
                padding: "12px", borderRadius: 10, fontSize: 15, fontWeight: 600,
                border: "none", cursor: cart.length === 0 || loading ? "not-allowed" : "pointer",
                background: cart.length === 0 || loading ? "#cbd5e1" : "var(--primary)",
                color: "white", transition: "background 0.2s",
              }}
            >
              {loading ? "Processing..." : "Finalize & Print Bill"}
            </button>
          </div>
        </div>
      </div>

      {showQtyModal && pendingItem && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowQtyModal(false); }}>
          <div className="modal" style={{ maxWidth: 500, width: "90%" }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{pendingItem.name}</h2>
              <button
                className="btn btn-sm btn-outline btn-icon"
                onClick={() => setShowQtyModal(false)}
              >✕</button>
            </div>
            <div className="modal-body" style={{ padding: 20 }}>
              <div style={{ marginBottom: 16, fontSize: 13, color: "#64748b" }}>
                Available in Stock: <strong style={{ color: "var(--primary)" }}>{formatQuantity(pendingItem.availableQty, pendingItem.unitsPerBox, pendingItem.unitsPerStrip, pendingItem.itemType)}</strong>
              </div>

              {pendingItem.itemType !== "TABLET" ? (
                <div className="form-group">
                  <label className="form-label">
                    Quantity ({pendingItem.itemType === "SYRUP" ? "Bottles" : pendingItem.itemType === "INJECTION" ? "Vials" : pendingItem.itemType === "OINTMENT" ? "Tubes" : "Units"})
                  </label>
                  <input
                    className="form-input"
                    type="number"
                    value={modalQty.tablets}
                    onChange={(e) => setModalQty({ ...modalQty, tablets: parseInt(e.target.value) || 0 })}
                    min={0}
                    autoFocus
                  />
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Boxes</label>
                    <input
                      className="form-input"
                      type="number"
                      value={modalQty.boxes}
                      onChange={(e) => setModalQty({ ...modalQty, boxes: parseInt(e.target.value) || 0 })}
                      min={0}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Strips</label>
                    <input
                      className="form-input"
                      type="number"
                      value={modalQty.strips}
                      onChange={(e) => setModalQty({ ...modalQty, strips: parseInt(e.target.value) || 0 })}
                      min={0}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tablets</label>
                    <input
                      className="form-input"
                      type="number"
                      value={modalQty.tablets}
                      onChange={(e) => setModalQty({ ...modalQty, tablets: parseInt(e.target.value) || 0 })}
                      min={0}
                    />
                  </div>
                </div>
              )}

              <div style={{ marginTop: 20, padding: 12, background: "#f8fafc", borderRadius: 8, fontSize: 14, fontWeight: 600, display: "flex", justifyContent: "space-between" }}>
                <span>Total Tablets:</span>
                <span style={{ color: "var(--primary)" }}>
                  {(modalQty.boxes * pendingItem.unitsPerBox) + (modalQty.strips * pendingItem.unitsPerStrip) + modalQty.tablets} units
                </span>
              </div>
            </div>
            <div className="modal-footer" style={{ padding: "16px 20px" }}>
              <button className="btn btn-outline" onClick={() => setShowQtyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmModalAdd}>Add to Bill</button>
            </div>
          </div>
        </div>
      )}

      {showCustomerModal && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCustomerModal(false); }}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Quick Add Customer</h2>
              <button className="btn btn-sm btn-outline btn-icon" onClick={() => setShowCustomerModal(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: 20 }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  className="form-input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  autoFocus
                />
              </div>
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Phone Number</label>
                <input
                  className="form-input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="077..."
                />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: "16px 20px" }}>
              <button className="btn btn-outline" onClick={() => setShowCustomerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleQuickAddCustomer} disabled={!customerName.trim() || loading}>
                {loading ? "Adding..." : "Add Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

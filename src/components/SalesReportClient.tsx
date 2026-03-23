"use client";

import { useState, useTransition } from "react";
import { getSalesReport } from "@/actions/sales";

type SaleRow = {
  id: string;
  createdAt: Date;
  invoiceNo: string;
  customer: { name: string } | null;
  status: string;
  netAmount: number;
  saleItems: { quantity: number; item: { name: string } }[];
};

const PAYMENT_TYPES = [
  { value: "ALL", label: "All Types" },
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "CREDIT", label: "Credit" },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function daysAgoStr(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function yesterdayStr() {
  return daysAgoStr(1);
}

export default function SalesReportClient() {
  const today = todayStr();

  const [activeTab, setActiveTab] = useState<"daily" | "range">("daily");
  const [selectedDate, setSelectedDate] = useState(today);
  const [dateFrom, setDateFrom] = useState(daysAgoStr(7));
  const [dateTo, setDateTo] = useState(today);
  const [paymentType, setPaymentType] = useState("ALL");
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [totalSales, setTotalSales] = useState(0);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();

  function fetchReport(from: string, to: string) {
    startTransition(async () => {
      const res = await getSalesReport({ dateFrom: from, dateTo: to, paymentType });
      setSales(res.sales as SaleRow[]);
      setTotalSales(res.totalSales);
      setHasLoaded(true);
      setPage(1);
    });
  }

  function handleQuickDate(type: "today" | "yesterday" | "last7") {
    const d = type === "today" ? today : type === "yesterday" ? yesterdayStr() : daysAgoStr(6);
    const end = type === "yesterday" ? yesterdayStr() : today;
    setSelectedDate(d);
    fetchReport(d, end);
  }

  function handleDailyFetch() {
    fetchReport(selectedDate, selectedDate);
  }

  function handleRangeFetch() {
    fetchReport(dateFrom, dateTo);
  }

  const totalPages = Math.max(1, Math.ceil(sales.length / rowsPerPage));
  const paginated = sales.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 className="page-title">Sales Report</h1>
        <button
          onClick={() => {
            // Simple CSV download
            const rows = [["Date", "Item Name", "Payment Type", "Qty Sold", "Amount"]];
            for (const s of sales) {
              for (const si of s.saleItems) {
                rows.push([
                  new Date(s.createdAt).toLocaleDateString(),
                  si.item.name,
                  s.status,
                  String(si.quantity),
                  s.netAmount.toFixed(2),
                ]);
              }
            }
            const csv = rows.map((r) => r.join(",")).join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "sales-report.csv";
            a.click();
          }}
          style={{
            display: "flex", alignItems: "center", gap: 6, padding: "8px 14px",
            border: "1px solid #e2e8f0", borderRadius: 8, background: "white",
            cursor: "pointer", fontSize: 13, color: "#374151", fontFamily: "Inter, sans-serif",
          }}
        >
          <span>📄</span> Download Report
        </button>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, marginBottom: 20, background: "#f1f5f9", borderRadius: 8, padding: 4, width: "fit-content" }}>
          {[{ key: "daily", label: "Daily Report" }, { key: "range", label: "Date Range" }].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as "daily" | "range")}
              style={{
                padding: "7px 18px", borderRadius: 6, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
                background: activeTab === tab.key ? "white" : "transparent",
                color: activeTab === tab.key ? "var(--primary)" : "#64748b",
                boxShadow: activeTab === tab.key ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.2s",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        {activeTab === "daily" ? (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#64748b", marginBottom: 4 }}>Select Date</div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="form-input"
                style={{ width: 160, fontSize: 13 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#64748b", marginBottom: 4 }}>Payment Type</div>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="form-input form-select"
                style={{ width: 140, fontSize: 13 }}
              >
                {PAYMENT_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>{pt.label}</option>
                ))}
              </select>
            </div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <button
                onClick={() => handleQuickDate("today")}
                style={{
                  padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer",
                  background: "var(--primary)", color: "white", fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
                }}
              >Today</button>
              <button
                onClick={() => handleQuickDate("yesterday")}
                style={{
                  padding: "8px 16px", borderRadius: 8, border: "1px solid #e2e8f0", cursor: "pointer",
                  background: "white", color: "#374151", fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
                }}
              >Yesterday</button>
              <button
                onClick={() => handleQuickDate("last7")}
                style={{
                  padding: "8px 16px", borderRadius: 8, border: "1px solid #e2e8f0", cursor: "pointer",
                  background: "white", color: "#374151", fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
                }}
              >Last 7 Days</button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#64748b", marginBottom: 4 }}>From</div>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="form-input"
                style={{ width: 160, fontSize: 13 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#64748b", marginBottom: 4 }}>To</div>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="form-input"
                style={{ width: 160, fontSize: 13 }}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#64748b", marginBottom: 4 }}>Payment Type</div>
              <select
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value)}
                className="form-input form-select"
                style={{ width: 140, fontSize: 13 }}
              >
                {PAYMENT_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>{pt.label}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleRangeFetch}
              style={{
                padding: "9px 20px", borderRadius: 8, border: "none", cursor: "pointer",
                background: "var(--primary)", color: "white", fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
              }}
            >Apply Filter</button>
          </div>
        )}

        {activeTab === "daily" && (
          <div style={{ marginTop: 12 }}>
            <button
              onClick={handleDailyFetch}
              style={{
                padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer",
                background: "var(--primary)", color: "white", fontSize: 13, fontWeight: 500, fontFamily: "Inter, sans-serif",
              }}
            >
              {isPending ? "Loading..." : "Search"}
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="card">
        {/* Sales Overview Header */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: "#1e293b" }}>Sales Overview</span>
            <span style={{
              background: hasLoaded ? "#dbeafe" : "#f1f5f9",
              color: hasLoaded ? "#1e40af" : "#94a3b8",
              borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 600,
              border: hasLoaded ? "1px solid #bfdbfe" : "1px solid #e2e8f0",
            }}>
              {sales.length} Sales
            </span>
          </div>
          {hasLoaded && (
            <span style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
              Total Sales: <span style={{ color: "var(--primary)" }}>Rs. {totalSales.toFixed(2)}</span>
            </span>
          )}
        </div>

        {/* Table */}
        <table className="data-table">
          <thead>
            <tr>
              <th>DATE</th>
              <th>ITEM NAME</th>
              <th>PAYMENT TYPE</th>
              <th>QTY SOLD</th>
              <th>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {!hasLoaded ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  Select a date and click Search to view the report
                </td>
              </tr>
            ) : isPending ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  <div className="loading-spinner" style={{ margin: "0 auto" }} />
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "#94a3b8", padding: 40 }}>
                  No records found
                </td>
              </tr>
            ) : (
              paginated.flatMap((sale) =>
                sale.saleItems.map((si, idx) => (
                  <tr key={`${sale.id}-${idx}`}>
                    <td>{new Date(sale.createdAt).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 500 }}>{si.item.name}</td>
                    <td>
                      <span className={`badge ${sale.status === "PAID" ? "badge-success" : sale.status === "PARTIAL" ? "badge-warning" : "badge-danger"}`}>
                        {sale.status}
                      </span>
                    </td>
                    <td>{si.quantity}</td>
                    <td style={{ fontWeight: 600, color: "var(--primary)" }}>Rs. {sale.netAmount.toFixed(2)}</td>
                  </tr>
                ))
              )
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

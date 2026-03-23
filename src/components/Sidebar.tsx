"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/actions/auth";

type NavChild = { href: string; label: string; icon: string };
type NavItem =
  | { href: string; label: string; icon: string; children?: undefined }
  | { label: string; icon: string; href?: undefined; children: NavChild[] };

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  {
    label: "Inventory",
    icon: "📦",
    children: [
      { href: "/inventory/category", label: "Category", icon: "🏷️" },
      { href: "/inventory/items", label: "Items", icon: "💊" },
      { href: "/inventory/supplier", label: "Supplier", icon: "🏭" },
      { href: "/inventory/stock", label: "Manage Stock", icon: "📋" },
    ],
  },
  { href: "/billing", label: "POS / Billing", icon: "💳" },
  { href: "/sales", label: "Sales History", icon: "📜" },
  { href: "/expiry", label: "Expiry Monitoring", icon: "⏰" },
  { href: "/low-stock", label: "Low Stock Items", icon: "⚠️" },
  {
    label: "Pending Payments",
    icon: "🕐",
    children: [
      { href: "/pending-sales-payment", label: "Customer", icon: "👤" },
      { href: "/pending-supplier-payment", label: "Supplier", icon: "🏭" },
    ],
  },
  {
    label: "Reports",
    icon: "📈",
    children: [
      { href: "/sales-report", label: "Sales Report", icon: "📊" },
      { href: "/inventory-report", label: "Inventory Report", icon: "📦" },
    ],
  },
  { href: "/customers", label: "customer", icon: "👤" },
];

export default function Sidebar({ 
    isCollapsed, 
    isMobileOpen 
}: { 
    isCollapsed: boolean;
    isMobileOpen: boolean;
}) {
  const pathname = usePathname();
  // ... rest of state
  const [inventoryOpen, setInventoryOpen] = useState(pathname.startsWith("/inventory"));
  const [pendingOpen, setPendingOpen] = useState(
    pathname.startsWith("/pending-sales-payment") || pathname.startsWith("/pending-supplier-payment")
  );
  const [reportsOpen, setReportsOpen] = useState(
    pathname.startsWith("/sales-report") || pathname.startsWith("/inventory-report")
  );

  type ToggleKey = "inventory" | "pending" | "reports";
  const toggleMap: Record<ToggleKey, [boolean, (v: boolean) => void]> = {
    inventory: [inventoryOpen, setInventoryOpen],
    pending: [pendingOpen, setPendingOpen],
    reports: [reportsOpen, setReportsOpen],
  };

  function getToggle(label: string): [boolean, (v: boolean) => void] {
    if (label === "Inventory") return toggleMap.inventory;
    if (label === "Pending Payments") return toggleMap.pending;
    if (label === "Reports") return toggleMap.reports;
    return [false, () => {}];
  }

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""} ${isMobileOpen ? "open" : ""}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">💊</div>
        <span>PharmaNest</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          if (item.children) {
            const [isOpen, setIsOpen] = getToggle(item.label);
            const isParentActive = item.children.some((c) => pathname === c.href);
            return (
              <div key={item.label}>
                <button
                  className={`nav-item ${isParentActive ? "active" : ""}`}
                  style={{ width: "100%", background: "none", border: "none" }}
                  onClick={() => setIsOpen(!isOpen)}
                >
                  <span>{item.icon}</span>
                  <span style={{ flex: 1, textAlign: "left" }}>{item.label}</span>
                  <span style={{ fontSize: 12 }}>{isOpen ? "▲" : "▼"}</span>
                </button>
                {isOpen && (
                  <div className="nav-sub">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`nav-item ${pathname === child.href ? "active" : ""}`}
                      >
                        <span>{child.icon}</span>
                        <span>{child.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href!}
              className={`nav-item ${pathname === item.href ? "active" : ""}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <form action={logoutAction}>
          <button
            type="submit"
            className="nav-item"
            style={{ width: "100%", background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </form>
      </div>
    </aside>
  );
}

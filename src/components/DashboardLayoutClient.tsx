"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import type { SessionPayload } from "@/lib/auth";

export default function DashboardLayoutClient({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <>
      <Sidebar isCollapsed={isCollapsed} isMobileOpen={isMobileOpen} />
      <Header 
        session={session} 
        isCollapsed={isCollapsed} 
        onToggle={() => {
            if (window.innerWidth <= 768) setIsMobileOpen(!isMobileOpen);
            else setIsCollapsed(!isCollapsed);
        }} 
      />
      {isMobileOpen && (
        <div 
          className="modal-overlay" 
          style={{ zIndex: 99, background: "rgba(0,0,0,0.3)" }} 
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <main className={`main-content ${isCollapsed ? "full-width" : ""}`}>
        <div className="page-content">{children}</div>
      </main>
    </>
  );
}

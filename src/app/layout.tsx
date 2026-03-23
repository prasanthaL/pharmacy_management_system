import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PharmaNest - Pharmacy Management",
  description: "Professional pharmacy management system with multi-tenant support",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

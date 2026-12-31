import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ASCEND 3.0 — Ansh Tyagi's Personal Command Center",
  description:
    "ASCEND 3.0 — a personal operating system for academics, GATE 2028, DSA, Python, AI/ML, semiconductor engineering and daily performance.",
};

export const viewport: Viewport = {
  themeColor: "#05060b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "QA Command Center", description: "Release readiness for QA teams" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }

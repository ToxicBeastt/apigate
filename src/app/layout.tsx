import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apigate — API Management System",
  description:
    "API management console for hashed API key lifecycle, sliding-window rate limiting, sanitized request logging, and OpenAPI docs.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NORTHLINE SUPPLY CO. · Inventory. Movement. Control.",
  description: "A fictional premium wholesale and warehouse operations demonstration by Hands in the Smoke.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

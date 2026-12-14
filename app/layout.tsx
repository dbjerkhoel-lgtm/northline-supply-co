import type { Metadata } from "next";
import "./globals.css";
import "./floor-remodel.css";
import "./admin-remodel.css";
import "./public-remodel.css";
import "./future-public.css";
import "./holo-shift.css";
import "./admin-future.css";
import "./admin-table-fit.css";
import "./admin-round2-layout.css";
import "./round2-card-fit.css";
import "./northline-boot.css";
import "./admin-phone-shell.css";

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

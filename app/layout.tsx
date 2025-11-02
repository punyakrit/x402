import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "x402 URL Shortener",
  description: "Pay-per-URL shortener powered by x402 payments",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}


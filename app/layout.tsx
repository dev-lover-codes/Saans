import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Saans — Your Breath Budget for smoggy days",
  description:
    "Saans turns the air-quality forecast into a daily breath budget for your family, and shows exactly how much each small choice saves.",
  openGraph: {
    title: "Saans — Your Breath Budget for smoggy days",
    description:
      "Turn hourly PM2.5 forecasts into a daily Breath Budget and see how small swaps save what you breathe.",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading headers() opts layout SSR into reading the per-request x-nonce for Next scripts.
  await headers();

  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

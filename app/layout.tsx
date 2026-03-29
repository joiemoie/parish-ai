import type { Metadata } from "next";
import { Cinzel, EB_Garamond } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  weight: ["400", "600", "700", "900"],
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  variable: "--font-garamond",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Parish Finder — Diocese of San Jose",
  description:
    "Find Catholic parishes, mass schedules, and sacrament times across the Diocese of San Jose.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${ebGaramond.variable} h-full`}
    >
      <body className="min-h-full flex flex-col relative">{children}</body>
    </html>
  );
}

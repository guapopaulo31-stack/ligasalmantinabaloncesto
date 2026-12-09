import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { prisma } from "@/lib/db";
import { KeepScroll } from "@/components/KeepScroll";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", weight: ["500", "600", "700"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const league = await prisma.league.findFirst({ orderBy: { createdAt: "asc" } }).catch(() => null);
  return {
    title: { default: league?.name ?? "Liga", template: `%s · ${league?.shortName ?? "Liga"}` },
    description: league?.description ?? "Plataforma oficial de la liga",
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0b0d" };

function contrastInk(hex: string) {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#fff";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255 > 0.62 ? "#111" : "#fff";
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const league = await prisma.league.findFirst({ orderBy: { createdAt: "asc" } }).catch(() => null);
  const accent = league?.primaryColor ?? "#ff6b00";
  const style = {
    "--accent": accent,
    "--accent-ink": contrastInk(accent),
    "--font-display": `var(--font-oswald), "Arial Narrow", Impact, sans-serif`,
    "--font-body": `var(--font-inter), system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
  } as React.CSSProperties;
  return (
    <html lang="es" className={`${inter.variable} ${oswald.variable}`} style={style}>
      <body>
        {children}
        <Suspense fallback={null}><KeepScroll /></Suspense>
      </body>
    </html>
  );
}

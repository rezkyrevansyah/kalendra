import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { RouteProgress } from "@/ui/route-progress";

export const metadata: Metadata = { title: { default: "Kalendra", template: "%s · Kalendra" }, description: "Kanal Elektronik Jadwal dan Rencana BAZNAS" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body><RouteProgress />{children}</body></html>;
}

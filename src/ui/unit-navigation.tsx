"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Bell, CalendarDays, ChartNoAxesColumn, ChevronRight, LayoutDashboard, ListChecks, Menu, NotebookPen, Search, Settings } from "lucide-react";

const links = [
  { label: "Ringkasan", route: "ringkasan", icon: LayoutDashboard },
  { label: "Agenda", route: "agenda", icon: CalendarDays },
  { label: "Hasil kegiatan", route: "hasil", icon: NotebookPen },
  { label: "Tindak lanjut", route: "tindak-lanjut", icon: ListChecks },
  { label: "Rekap", route: "rekap", icon: ChartNoAxesColumn },
  { label: "Pengaturan", route: "pengaturan", icon: Settings },
];

export function UnitNavigation({ unit }: { unit: string }) {
  const segment = useSelectedLayoutSegment();
  return <nav className="sidebar-menu" aria-label="Navigasi utama">
    {links.map(({ label, route, icon: Icon }) => <Link key={route} href={`${unit}/${route}`}
      aria-current={segment === route ? "page" : undefined}><Icon size={18} />{label}</Link>)}
  </nav>;
}

export function UnitTopbar({ unit }: { unit: string }) {
  const segment = useSelectedLayoutSegment();
  const label = segment === "cari-agenda" ? "Pencarian agenda" : links.find(({ route }) => route === segment)?.label ?? "Ringkasan";
  return <header className="topbar">
    <div className="breadcrumb">Ruang kerja <ChevronRight aria-hidden size={14} /><strong>{label}</strong></div>
    <div className="topbar-actions"><Link className="button" href={`${unit}/cari-agenda`}><Search size={16} />Cari agenda</Link>
      <Link className="icon-button attention-link" href={`${unit}/ringkasan#perlu-perhatian`} aria-label="Perlu perhatian"><Bell size={18} /></Link></div>
  </header>;
}

export function MobileMenu({ children }: { children: React.ReactNode }) {
  return <details onClick={(event) => {
    if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.open = false;
  }}><summary aria-label="Buka menu"><Menu size={23} /></summary><div className="mobile-menu">{children}</div></details>;
}

import Link from "next/link";
import { workspace } from "@/auth/server";
import { SignOut } from "@/auth/controls";
import { agendaPath } from "@/agenda/data";
import { BaznasLogo, KalendraLogo } from "@/ui/brand";
import { MobileMenu, UnitNavigation, UnitTopbar } from "@/ui/unit-navigation";
import { roleLabels } from "@/auth/roles";

export default async function UnitLayout({ children, params }: LayoutProps<"/unit/[slug]">) {
  const { slug } = await params;
  const { user, unit, available } = await workspace(slug);
  const base = agendaPath(slug);
  const unitPath = `/unit/${slug}`;
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const availableUnits = available.length > 1 && <nav className="unit-list" aria-label="Ganti unit">
    {available.map((entry) => <Link key={entry.id} aria-current={entry.id === unit.id ? "true" : undefined} href={agendaPath(entry.slug)}>{entry.name}</Link>)}
  </nav>;
  const brand = <Link href={`${unitPath}/ringkasan`} className="brand"><KalendraLogo size={55} />Kalendra</Link>;

  return <div className="app-shell">
    <a className="skip-link button primary" href="#konten">Lewati ke konten</a>
    <aside className="sidebar">
      {brand}
      <div className="unit-badge"><strong>{unit.name}</strong><small><BaznasLogo width={26} height={20} />BAZNAS RI</small></div>
      {availableUnits}
      <UnitNavigation unit={unitPath} />
      <details className="account"><summary className="account-info"><span className="avatar">{initials}</span><span><strong>{user.name}</strong><small>{roleLabels[unit.role]}</small></span></summary>
        <div className="account-menu"><Link className="button" href={`${unitPath}/pengaturan/akun`}>Akun saya</Link><SignOut /></div>
      </details>
    </aside>
    <div className="workspace">
      <UnitTopbar unit={unitPath} />
      <header className="mobile-bar">{brand}<MobileMenu>
        <strong>{unit.name}</strong>{availableUnits}<UnitNavigation unit={unitPath} />
        <div className="mobile-menu-links"><Link href={`${unitPath}/cari-agenda`}>Cari agenda</Link><Link href={`${base}/template`}>Template</Link><Link href={`${base}/lokasi`}>Lokasi</Link><Link href={`${unitPath}/pengaturan/akun`}>Akun saya</Link></div><SignOut />
      </MobileMenu></header>
      <main className="workspace-content" id="konten" tabIndex={-1}>{children}</main>
    </div>
  </div>;
}

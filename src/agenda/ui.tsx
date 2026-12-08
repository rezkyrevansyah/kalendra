import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { statusLabels, type AgendaStatus } from "./data";

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return <div className="page-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions}</div>;
}

export function TabbedPageHeader({ title, subtitle, tabs, actions }: {
  title: string; subtitle: React.ReactNode; tabs: React.ReactNode; actions?: React.ReactNode;
}) {
  return <header className="tabbed-header">
    <PageTitle title={title} subtitle={subtitle} />
    <div className="tabbed-header-tabs">{tabs}</div>
    {actions && <div className="tabbed-header-actions">{actions}</div>}
  </header>;
}

export function AgendaTabs({ base, active, showPublications = false }: { base: string; active: "Jadwal" | "Template" | "Lokasi" | "Riwayat publikasi"; showPublications?: boolean }) {
  const tabs = [{ label: "Jadwal", url: base }, { label: "Template", url: `${base}/template` }, { label: "Lokasi", url: `${base}/lokasi` }];
  if (showPublications) tabs.push({ label: "Riwayat publikasi", url: `${base}/publikasi` });
  return <nav className="tabs" aria-label="Bagian agenda">
    {tabs.map(({ label, url }) => <Link key={label} href={url} aria-current={active === label ? "page" : undefined}>{label}</Link>)}
  </nav>;
}

export function Status({ value }: { value: AgendaStatus }) {
  return <span className={`status status-${value}`}>{statusLabels[value]}</span>;
}

export function DetailRow({ title, description, icon, href, external = false, badge }: { title: string; description: string; icon: React.ReactNode; href?: string; external?: boolean; badge?: React.ReactNode }) {
  const contents = <><span className="detail-icon">{icon}</span><span><strong>{title}</strong><small>{description}</small></span>
    {(badge || href) && <span className="detail-trailing">{badge}{href && <ChevronRight size={16} />}</span>}</>;
  if (!href) return <div className="detail-row">{contents}</div>;
  return external ? <a className="detail-row" href={href} target="_blank" rel="noreferrer">{contents}</a> : <Link className="detail-row" href={href}>{contents}</Link>;
}

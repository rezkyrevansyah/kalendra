import Link from "next/link";
import { ChevronDown, Eye, LayoutTemplate, Pencil, Plus } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, getLocations, getParticipants, getTemplates } from "@/agenda/data";
import { duration } from "@/agenda/dates";
import { AgendaTabs, TabbedPageHeader } from "@/agenda/ui";
import { DeleteTemplateButton } from "@/agenda/delete-template-button";
import { activityLocation } from "@/agenda/validation";
import { Pagination } from "@/ui/pagination";
import { paginate, pageSizes } from "@/ui/paginate";
import { ScrollTable } from "@/ui/scroll-table";

export const metadata = { title: "Template agenda" };
const kinds = { daring: "Daring", luring: "Luring", hibrida: "Hibrida" };

export default async function Templates({ params, searchParams }: PageProps<"/unit/[slug]/agenda/template">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const [entries, locations, participants] = await Promise.all([getTemplates(unit.id), getLocations(unit.id), getParticipants(unit.id)]);
  const base = agendaPath(slug);
  const isAdmin = unit.role === "admin";
  const kind = typeof query.jenis === "string" && Object.hasOwn(kinds, query.jenis) ? query.jenis as keyof typeof kinds : undefined;
  const filtered = entries.filter((entry) => !kind || entry.kind === kind);
  const { entries: rows, page, lastPage, pageSize, total } = paginate(filtered, query);
  function url(changes: Record<string, string> = {}) {
    const merged: Record<string, string> = { ...(kind ? { jenis: kind } : {}), ...(pageSize !== pageSizes[0] ? { per: String(pageSize) } : {}), ...changes };
    const next = new URLSearchParams(Object.entries(merged).filter(([, value]) => value));
    return `${base}/template${next.size ? `?${next}` : ""}`;
  }
  return <>
    <TabbedPageHeader title="Template agenda" subtitle="Susun agenda berulang dari template."
      tabs={<AgendaTabs base={base} active="Template" showPublications={isAdmin} />} actions={isAdmin &&
      <Link className="button primary" href={`${base}/template/baru`}><Plus size={16} />Buat template</Link>} />
    <div className="list-tools">
      <details key={kind ?? "all"} className="dropdown"><summary className="button"><ChevronDown size={16} />{kind ? kinds[kind] : "Semua jenis"}</summary><div className="dropdown-panel">
        <Link href={url({ jenis: "", halaman: "" })}>Semua jenis</Link>
        {Object.entries(kinds).map(([value, label]) => <Link key={value} href={url({ jenis: value, halaman: "" })} aria-current={value === kind ? "true" : undefined}>{label}</Link>)}
      </div></details></div>
    {query.dihapus === "1" && <p className="notice" role="status">Template dihapus.</p>}
    {rows.length ? <>
      <ScrollTable label="Tabel template agenda"><table className="template-table"><thead><tr><th>Nama template</th><th>Jenis</th><th>Durasi</th><th>Lokasi</th><th>Peserta</th><th>Aksi</th></tr></thead><tbody>
        {rows.map((entry) => {
          const name = entry.name ?? entry.title;
          return <tr key={entry.id}>
            <th scope="row"><Link href={`${base}/template/${entry.id}`}>{name}</Link></th>
            <td>{kinds[entry.kind]}</td>
            <td>{duration(entry.startTime, entry.endTime)}</td><td>{locations.find(({ id }) => id === entry.locationId)?.name ?? activityLocation(entry.meetingUrl)}</td>
            <td>{participants.filter(({ id }) => entry.participantIds.includes(id)).map(({ name: person }) => person).join(", ") || "Belum dipilih"}</td>
            <td><div className="row-actions"><Link className="button" href={`${base}/template/${entry.id}`} aria-label={`Lihat detail ${name}`}><Eye size={14} />Detail</Link>
              {isAdmin && <><Link className="button" href={`${base}/template/${entry.id}/edit`} aria-label={`Ubah ${name}`}><Pencil size={14} />Ubah</Link>
                <DeleteTemplateButton compact slug={slug} id={entry.id} name={name} /></>}</div></td>
          </tr>;
        })}
      </tbody></table></ScrollTable>
      <Pagination page={page} lastPage={lastPage} total={total} pageSize={pageSize} noun="template" sizes={pageSizes}
        href={(target) => url({ halaman: String(target) })} sizeHref={(size) => url({ per: String(size), halaman: "" })} />
    </> : <section className="panel empty"><LayoutTemplate size={26} /><h2>{kind ? "Tidak ada template untuk jenis ini" : "Belum ada template"}</h2>
      {kind ? <Link className="button" href={`${base}/template`}>Lihat semua template</Link> : <p>Template dibuat dari agenda yang sering berulang.</p>}</section>}
  </>;
}

import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, getLocations, getParticipants, getTemplates } from "@/agenda/data";
import { duration } from "@/agenda/dates";
import { AgendaTabs, TabbedPageHeader } from "@/agenda/ui";
import { activityLocation } from "@/agenda/validation";
import { ScrollTable } from "@/ui/scroll-table";

export default async function Templates({ params, searchParams }: PageProps<"/unit/[slug]/agenda/template">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const [entries, locations, participants] = await Promise.all([getTemplates(unit.id), getLocations(unit.id), getParticipants(unit.id)]);
  const base = agendaPath(slug);
  const kinds = { daring: "Daring", luring: "Luring", hibrida: "Hibrida" };
  const kind = typeof query.jenis === "string" && Object.hasOwn(kinds, query.jenis) ? query.jenis as keyof typeof kinds : undefined;
  const filtered = entries.filter((entry) => !kind || entry.kind === kind);
  return <>
    <TabbedPageHeader title="Template agenda" subtitle="Gunakan template untuk menyusun agenda berulang."
      tabs={<AgendaTabs base={base} active="Template" showPublications={unit.role === "admin"} />} actions={unit.role === "admin" &&
      <Link className="button primary" href={`${base}/template/baru`}><Plus size={16} />Buat template</Link>} />
    <div className="list-tools">
      <details className="dropdown"><summary className="button"><ChevronDown size={16} />{kind ? kinds[kind] : "Semua"}</summary><div className="dropdown-panel">
        <Link href={`${base}/template`}>Semua</Link>{Object.entries(kinds).map(([value, label]) => <Link key={value} href={`${base}/template?jenis=${value}`}>{label}</Link>)}
      </div></details></div>
    {filtered.length ? <ScrollTable label="Tabel template agenda"><table><thead><tr><th>Nama template</th><th>Durasi</th><th>Lokasi</th><th>Peserta</th></tr></thead><tbody>
      {filtered.map((entry) => <tr key={entry.id}>
        <th scope="row">{unit.role === "admin" ? <Link href={`${base}/baru?template=${entry.id}`}>{entry.name ?? entry.title}</Link> : entry.name ?? entry.title}</th>
        <td>{duration(entry.startTime, entry.endTime)}</td><td>{locations.find(({ id }) => id === entry.locationId)?.name ?? activityLocation(entry.meetingUrl)}</td>
        <td>{participants.filter(({ id }) => entry.participantIds.includes(id)).map(({ name }) => name).join(", ") || "Belum dipilih"}</td>
      </tr>)}
    </tbody></table></ScrollTable> : <section className="panel empty"><h2>{kind ? "Tidak ada template untuk jenis ini" : "Belum ada template"}</h2>
      {kind && <Link className="button" href={`${base}/template`}>Lihat semua template</Link>}</section>}
  </>;
}

import Link from "next/link";
import { ChevronDown, ExternalLink, Plus } from "lucide-react";
import { workspace } from "@/auth/server";
import { agendaPath, getLocations } from "@/agenda/data";
import { AgendaTabs, TabbedPageHeader } from "@/agenda/ui";
import { mapsLink } from "@/agenda/validation";
import { ScrollTable } from "@/ui/scroll-table";

export default async function Locations({ params, searchParams }: PageProps<"/unit/[slug]/agenda/lokasi">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit } = await workspace(slug);
  const base = agendaPath(slug);
  const savedMaps = query.maps === "tersimpan";
  const entries = (await getLocations(unit.id)).filter(({ mapsUrl }) => !savedMaps || mapsUrl);
  return <>
    <TabbedPageHeader title="Daftar lokasi" subtitle="Kelola daftar lokasi."
      tabs={<AgendaTabs base={base} active="Lokasi" showPublications={unit.role === "admin"} />} actions={unit.role === "admin" &&
      <Link className="button primary" href={`${base}/lokasi/baru`}><Plus size={16} />Tambah lokasi</Link>} />
    <div className="list-tools">
      <details className="dropdown"><summary className="button"><ChevronDown size={16} />{savedMaps ? "Dengan link Maps" : "Semua"}</summary><div className="dropdown-panel">
        <Link href={`${base}/lokasi`}>Semua</Link><Link href={`${base}/lokasi?maps=tersimpan`}>Dengan link Maps</Link>
      </div></details></div>
    {query.tambah === "1" && <p className="notice" role="status">Lokasi ditambahkan.</p>}
    {entries.length ? <ScrollTable label="Tabel lokasi agenda"><table><thead><tr><th>Nama venue</th><th>Alamat</th><th>Maps</th></tr></thead><tbody>
      {entries.map(({ id, name, address, mapsUrl }) => <tr key={id}><th scope="row">{name}</th><td>{address}</td>
        <td><a className="text-link" href={mapsLink(name, address, mapsUrl)} target="_blank" rel="noreferrer">Buka Maps <ExternalLink size={14} /></a></td></tr>)}
    </tbody></table></ScrollTable> : <section className="panel empty"><h2>{savedMaps ? "Tidak ada lokasi dengan link Maps" : "Belum ada lokasi"}</h2>
      {savedMaps && <Link className="button" href={`${base}/lokasi`}>Lihat semua lokasi</Link>}</section>}
  </>;
}

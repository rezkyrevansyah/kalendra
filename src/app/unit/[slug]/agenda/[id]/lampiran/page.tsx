import Link from "next/link";
import { Link2Off } from "lucide-react";
import { notFound } from "next/navigation";
import { agendaPath, getAgenda } from "@/agenda/data";
import { PageTitle } from "@/agenda/ui";
import { adminWorkspace } from "@/auth/server";
import { listAttachments } from "@/agenda/attachments";
import { CopyShareLink } from "@/agenda/copy-share-link";
import { setAttachmentShare } from "@/agenda/attachment-actions";
import { ScrollTable } from "@/ui/scroll-table";

export default async function ManageAttachmentLinks({ params, searchParams }: PageProps<"/unit/[slug]/agenda/[id]/lampiran">) {
  const [{ slug, id }, { nonaktif }] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const entry = await getAgenda(unit.id, id);
  if (!entry) notFound();
  const files = await listAttachments(unit.id, id);
  const selected = files.find((file) => file.shareToken && file.id === nonaktif);
  const agenda = `${agendaPath(slug)}/${id}`;
  const base = `${agenda}/lampiran`;

  return <>
    <PageTitle title="Kelola link lampiran" subtitle={`${entry.agenda.title} / Lampiran`}
      actions={<Link className="button" href={agenda}>Kembali ke agenda</Link>} />
    {files.length ? <ScrollTable label="Tabel link lampiran" className="attachment-table"><table>
      <thead><tr><th scope="col">Lampiran</th><th scope="col">Akses</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead>
      <tbody>{files.map((file) => <tr key={file.id}>
        <th scope="row"><Link href={`${base}/${file.id}`}>{file.name}</Link></th>
        <td>{file.shareToken ? "Siapa pun dengan link" : "Hanya anggota"}</td>
        <td>{file.shareToken ? <span className="status status-aktif">Aktif</span> : <span className="status status-batal">Nonaktif</span>}</td>
        <td><div className="attachment-table-actions">{file.shareToken ? <>
          <CopyShareLink path={`/lampiran/${file.shareToken}`} />
          <Link href={`${base}?nonaktif=${file.id}#konfirmasi-link`} className="text-link" aria-label={`Nonaktifkan link ${file.name}`}>Nonaktifkan link</Link>
        </> :
          <form action={setAttachmentShare.bind(null, slug, id, file.id, true)}><button className="plain-action">Bagikan</button></form>}</div></td>
      </tr>)}</tbody>
    </table></ScrollTable> : <div className="panel empty"><h2>Belum ada lampiran</h2>
      {entry.agenda.status === "terjadwal" && <Link className="button" href={agenda + "/edit#lampiran"}>Tambah lampiran</Link>}</div>}
    {selected && <section className="panel attachment-confirm" id="konfirmasi-link" tabIndex={-1}>
      <h2>Nonaktifkan link lampiran?</h2>
      <p className="muted">Link ini tidak akan menerbitkan akses baru. Akses sementara yang sudah dibuka tetap berlaku hingga habis.</p>
      <form className="form-actions" action={setAttachmentShare.bind(null, slug, id, selected.id, false)}>
        <Link className="button" href={base}>Batal</Link><button className="button danger"><Link2Off size={16} />Nonaktifkan link</button>
      </form>
    </section>}
  </>;
}

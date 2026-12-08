import Link from "next/link";
import { notFound } from "next/navigation";
import { getAgenda } from "@/agenda/data";
import { formattedDate } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";
import { notesWorkspace, workspace } from "@/auth/server";
import { ActionForm } from "@/ui/action-form";
import { saveResult } from "./actions";
import { getResult, listTasks } from "./data";

export async function AgendaResults({ slug, id, edit = false }: { slug: string; id: string; edit?: boolean }) {
  const { unit } = await (edit ? notesWorkspace(slug) : workspace(slug));
  const entry = await getAgenda(unit.id, id);
  if (!entry || entry.agenda.status !== "terlaksana") notFound();
  const [result, tasks] = await Promise.all([getResult(unit.id, id), listTasks(unit.id, { agendaId: id })]);
  const base = "/unit/" + slug;
  const self = base + "/hasil/" + id;
  const canEdit = unit.role === "admin" || unit.role === "notulis";
  return <>
    <PageTitle title={edit ? result ? "Edit hasil" : "Catat hasil" : result ? "Hasil " + entry.agenda.title : "Hasil belum dicatat"}
      subtitle={entry.agenda.title + " · " + formattedDate(entry.agenda.eventDate, true)}
      actions={canEdit && !edit && <Link className="button primary" href={self + "/edit"}>{result ? "Edit hasil" : "Catat hasil"}</Link>} />
    <div className="list-tools"><Link className="button" href={base + "/agenda/" + id}>Lihat agenda</Link>
      <Link className="button" href={edit ? self : base + "/hasil"}>{edit ? "Batal" : "Riwayat hasil"}</Link></div>
    {edit ? <ActionForm action={saveResult.bind(null, slug, id)} label="Simpan hasil">
      <div className="editor-layout">
        <section className="panel detail-panel form-stack"><h2>Catatan rapat</h2>
          <label>Kesimpulan<textarea name="conclusion" rows={5} maxLength={10_000} required defaultValue={result?.conclusion} /></label>
          <label>Keputusan<textarea name="decisions" rows={5} maxLength={10_000} defaultValue={result?.decisions} /></label>
        </section>
        <aside className="panel detail-panel form-stack"><h2>Tindak lanjut</h2>
          <p className="muted">Tambahkan tugas setelah hasil tersimpan, atau tandai jika tidak ada pekerjaan lanjutan.</p>
          {!tasks.length && <label className="check-line"><input type="checkbox" name="noFollowUp" value="yes" defaultChecked={result?.noFollowUp} />Tidak ada tindak lanjut</label>}
        </aside>
      </div>
    </ActionForm> : <div className="editor-layout">
      <div className="form-stack">
        <section className="panel detail-panel"><h2>Kesimpulan</h2><p className="preserve-lines">{result?.conclusion || "Belum ada kesimpulan."}</p></section>
        <section className="panel detail-panel"><h2>Keputusan</h2><p className="preserve-lines">{result?.decisions || "Belum ada keputusan."}</p></section>
      </div>
      <aside className="panel detail-panel form-stack"><h2>Tindak lanjut</h2>
        {tasks.map(({ task }) => <Link className="text-link" key={task.id} href={base + "/tindak-lanjut/" + task.id}>{task.title}</Link>)}
        {!tasks.length && <p className="muted">{result?.noFollowUp ? "Tidak ada tindak lanjut." : "Belum ada tugas."}</p>}
        {canEdit && <div><Link className="button" href={base + "/tindak-lanjut/baru?agenda=" + id}>Buat tindak lanjut</Link></div>}
      </aside>
    </div>}
  </>;
}

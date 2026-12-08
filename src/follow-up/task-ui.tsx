import Link from "next/link";
import { notFound } from "next/navigation";
import { formattedDate, today } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";
import { notesWorkspace } from "@/auth/server";
import { ActionForm } from "@/ui/action-form";
import { listAgendas } from "@/agenda/data";
import { saveTask } from "./actions";
import { taskDetail, unitMembers } from "./data";
import { isOverdue, taskLabels, type TaskStatus } from "./status";

export function TaskBadge({ status, dueDate }: { status: TaskStatus; dueDate: string }) {
  const overdue = isOverdue(dueDate, status, today());
  const variant = overdue ? "batal" : { belum_mulai: "terjadwal", dikerjakan: "terjadwal", kendala: "pending", selesai: "aktif" }[status];
  return <span className={"status status-" + variant}>{overdue ? "Lewat tenggat" : taskLabels[status]}</span>;
}

export async function TaskEditor({ slug, taskId, agendaId }: { slug: string; taskId?: string; agendaId?: string }) {
  const { unit } = await notesWorkspace(slug);
  const [row, members, agendas] = await Promise.all([
    taskId ? taskDetail(unit.id, taskId) : undefined,
    unitMembers(unit.id),
    taskId ? [] : listAgendas(unit.id, { q: "", status: "terlaksana" }),
  ]);
  if (taskId && !row) notFound();
  const task = row?.task;
  const base = "/unit/" + slug + "/tindak-lanjut";
  const source = agendas.find(({ agenda }) => agenda.id === agendaId)?.agenda;
  if (!task && !agendas.length) return <>
    <PageTitle title="Buat tindak lanjut" />
    <section className="panel empty">
      <h2>Pilih agenda yang sudah terlaksana</h2>
      <p>Tandai agenda asal sebagai terlaksana agar bisa membuat tugas.</p>
      <Link className="button primary" href={"/unit/" + slug + "/agenda"}>Buka jadwal agenda</Link>
    </section>
  </>;
  return <>
    <PageTitle title={task ? "Edit tugas" : "Buat tindak lanjut"} subtitle="Tindak lanjut" />
    <div className="editor-layout">
      <section className="panel detail-panel form-stack"><h2>Detail tugas</h2>
        <ActionForm label={task ? "Simpan perubahan" : "Simpan tugas"} action={saveTask.bind(null, slug, task?.id ?? null)}>
          {task ? <><input type="hidden" name="agenda" value={task.agendaId} /><p className="muted">{row?.agenda.title}</p></>
            : <label>Agenda asal<select name="agenda" required defaultValue={source?.id ?? ""}><option value="">Pilih agenda terlaksana</option>
              {agendas.map(({ agenda }) => <option key={agenda.id} value={agenda.id}>{agenda.title} · {formattedDate(agenda.eventDate)}</option>)}
            </select></label>}
          <label>Judul tugas<input name="title" maxLength={200} required defaultValue={task?.title} /></label>
          <div className="filter-row"><label>PIC<select name="assignee" required defaultValue={task?.assigneeId ?? ""}><option value="">Pilih penanggung jawab</option>
            {members.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select></label><label>Tenggat<input type="date" name="due" required defaultValue={task?.dueDate} /></label></div>
          <label>Hasil yang diharapkan<textarea name="expected" rows={4} maxLength={4000} required defaultValue={task?.expected} /></label>
        </ActionForm>
      </section>
      <aside className="panel detail-panel form-stack"><h2>Agenda asal</h2><p className="muted">{row?.agenda.title ?? source?.title ?? "Pilih agenda yang sudah terlaksana."}</p>
        <Link className="button" href={task ? base + "/" + task.id : source ? base + "?agenda=" + source.id : base}>Kembali</Link>
      </aside>
    </div>
  </>;
}

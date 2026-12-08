import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, History, Pencil } from "lucide-react";
import { formattedDate } from "@/agenda/dates";
import { DetailRow, PageTitle } from "@/agenda/ui";
import { workspace } from "@/auth/server";
import { ActionForm } from "@/ui/action-form";
import { saveProgress } from "@/follow-up/actions";
import { taskDetail, taskHistory, unitMembers } from "@/follow-up/data";
import { canUpdateTask, taskLabels } from "@/follow-up/status";
import { TaskBadge } from "@/follow-up/task-ui";
import { listTelegramGroups } from "@/telegram/publication";
import { shareTask } from "@/telegram/task-share";

export default async function TaskPage({ params, searchParams }: PageProps<"/unit/[slug]/tindak-lanjut/[id]">) {
  const [{ slug, id }, query] = await Promise.all([params, searchParams]);
  const { unit, user } = await workspace(slug);
  const row = await taskDetail(unit.id, id);
  if (!row) notFound();
  const { task, agenda, jira } = row;
  const isAdmin = unit.role === "admin";
  const canWrite = isAdmin || unit.role === "notulis";
  const canUpdate = canUpdateTask(unit.role, user.id, task.assigneeId);
  const base = "/unit/" + slug;
  const self = base + "/tindak-lanjut/" + id;
  const [members, activity, groups] = await Promise.all([unitMembers(unit.id), taskHistory(id), isAdmin ? listTelegramGroups(unit.id) : []]);

  return <>
    <PageTitle title={task.title} subtitle={agenda.title + " / Tindak lanjut"}
      actions={canWrite && <Link className="button primary" href={self + "/edit"}><Pencil size={16} />Edit tugas</Link>} />
    {query.progres && <p className="notice" role="status">Progres disimpan.</p>}
    {query.telegram && <p className="notice" role="status">Ringkasan dikirim ke Telegram.</p>}
    <div className="editor-layout">
      <div className="form-stack">
        <section className="panel detail-panel"><h2>Hasil yang diharapkan</h2><p className="preserve-lines">{task.expected}</p>
          <DetailRow title={agenda.title} description="Agenda asal · Lihat keputusan rapat" icon={<FileText size={16} />} href={base + "/hasil/" + agenda.id} />
        </section>
        <section className="panel detail-panel"><h2>Riwayat aktivitas</h2>
          {!activity.length && <p className="muted">Belum ada pembaruan progres.</p>}
          {activity.map((event) => <div key={event.id}><DetailRow title={(event.name || "Anggota") + " · " + taskLabels[event.status]}
            description={new Date(event.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB · " + event.source} icon={<History size={16} />} />
            {event.note && <p className="preserve-lines">{event.note}</p>}</div>)}
        </section>
      </div>
      <aside className="form-stack">
        <section className="panel detail-panel form-stack"><h2>Progres</h2><div><TaskBadge status={task.status} dueDate={task.dueDate} /></div>
          <label>PIC<input readOnly value={members.find((member) => member.id === task.assigneeId)?.name ?? "Akun tidak aktif"} /></label>
          <label>Tenggat<input readOnly value={formattedDate(task.dueDate, true)} /></label>
          {canUpdate ? <ActionForm label="Simpan progres" action={saveProgress.bind(null, slug, id)}>
            <label>Status<select name="status" defaultValue={task.status}>{Object.entries(taskLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label>Keterangan<textarea name="note" rows={3} maxLength={2000} defaultValue={task.progress} /></label>
          </ActionForm> : task.progress && <p className="preserve-lines">{task.progress}</p>}
        </section>
        {(jira?.issueUrl || isAdmin) && <section className="panel detail-panel form-stack">
          {jira?.issueUrl && <a className="text-link" href={jira.issueUrl} target="_blank" rel="noreferrer">{jira.issueKey}</a>}
          {isAdmin && <div><Link className="button" href={self + "/jira"}>{jira ? "Lihat status Jira" : "Buat issue di Jira"}</Link></div>}
          {isAdmin && !!groups.length && <ActionForm label="Bagikan ke Telegram" action={shareTask.bind(null, slug, id)}>
            <label>Grup Telegram<select name="chatId" required defaultValue=""><option value="">Pilih grup</option>{groups.map((group) => <option key={group.chatId} value={group.chatId}>{group.title}</option>)}</select></label>
          </ActionForm>}
        </section>}
      </aside>
    </div>
  </>;
}

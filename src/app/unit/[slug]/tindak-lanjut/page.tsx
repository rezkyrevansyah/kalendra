import Link from "next/link";
import { Plus } from "lucide-react";
import { z } from "zod";
import { isoDate, calendarMonth, formattedDate } from "@/agenda/dates";
import { PageTitle } from "@/agenda/ui";
import { workspace } from "@/auth/server";
import { getAgenda } from "@/agenda/data";
import { listTasks, validPeriod, unitMembers } from "@/follow-up/data";
import { TaskBadge } from "@/follow-up/task-ui";
import { taskLabels, type TaskStatus } from "@/follow-up/status";
import { ScrollTable } from "@/ui/scroll-table";

export default async function Tasks({ params, searchParams }: PageProps<"/unit/[slug]/tindak-lanjut">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { unit, user } = await workspace(slug);
  const mode = query.tampilan === "saya" || query.tampilan === "lewat" ? query.tampilan : "";
  const base = "/unit/" + slug + "/tindak-lanjut";
  const agendaId = z.uuid().safeParse(query.agenda).data;
  const month = typeof query.bulan === "string" && isoDate(query.bulan + "-01") ? query.bulan : "";
  const days = month ? calendarMonth(month).days.filter((day) => day !== null) : [];
  const period = validPeriod(query.mulai, query.sampai);
  const pic = typeof query.pic === "string" ? query.pic.slice(0, 128) : "";
  const status = typeof query.status === "string" && Object.hasOwn(taskLabels, query.status) ? query.status as TaskStatus : undefined;
  const [rows, members, source] = await Promise.all([listTasks(unit.id, {
    start: days[0] ?? period?.start, end: days.at(-1) ?? period?.end, assignee: mode === "saya" ? user.id : pic || undefined,
    overdue: mode === "lewat", status, agendaId,
  }), unitMembers(unit.id), agendaId ? getAgenda(unit.id, agendaId) : undefined]);
  const canCreate = (unit.role === "admin" || unit.role === "notulis") && (!agendaId || source?.agenda.status === "terlaksana");
  const names = new Map(members.map((member) => [member.id, member.name]));
  const tabs = [["", "Semua tugas"], ["saya", "Tugas saya"], ["lewat", "Lewat tenggat"]];
  return <>
    <PageTitle title="Tindak lanjut" subtitle="Pantau tugas dari hasil kegiatan."
      actions={canCreate && <Link className="button primary" href={base + "/baru" + (agendaId ? "?agenda=" + agendaId : "")}><Plus size={16} />Buat tindak lanjut</Link>} />
    {agendaId && <section className="panel form-stack">
      <h2>{source ? source.agenda.title : "Agenda tidak tersedia"}</h2>
      {source && source.agenda.status !== "terlaksana" && <p className="muted">Tindak lanjut dapat dibuat setelah agenda ditandai terlaksana.</p>}
      <div className="list-tools">
        {source && <Link className="button" href={`/unit/${slug}/agenda/${agendaId}`}>Buka agenda asal</Link>}
        <Link className="button" href={base}>Lihat semua tugas</Link>
      </div>
    </section>}
    <nav className="tabs" aria-label="Daftar tugas">{tabs.map(([value, title]) => {
      const params = new URLSearchParams({ tampilan: value, bulan: month, ...(period ? { mulai: period.start, sampai: period.end } : {}), ...(agendaId ? { agenda: agendaId } : {}) });
      return <Link key={value} aria-current={mode === value ? "page" : undefined} href={base + "?" + params}>{title}</Link>;
    })}</nav>
    <form className="filter-row" action={base}>
      <input type="hidden" name="tampilan" value={mode} />
      {agendaId && <input type="hidden" name="agenda" value={agendaId} />}
      {period && <><input type="hidden" name="mulai" value={period.start} /><input type="hidden" name="sampai" value={period.end} /></>}
      <label>Bulan<input type="month" name="bulan" defaultValue={month} /></label>
      {mode !== "saya" && <label>PIC<select name="pic" defaultValue={pic}><option value="">Semua PIC</option>{members.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}</select></label>}
      <label>Status<select name="status" defaultValue={status ?? ""}><option value="">Semua status</option>{Object.entries(taskLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="button">Tampilkan</button>
    </form>
    <ScrollTable label="Tabel tindak lanjut"><table><thead><tr><th>Tugas / Agenda asal</th><th>PIC</th><th>Tenggat</th><th>Status</th><th>Jira</th></tr></thead><tbody>
      {rows.map(({ task, agenda, jira }) => <tr key={task.id}><th scope="row"><Link href={base + "/" + task.id}>{task.title}</Link><div><small>{agenda.title}</small></div></th>
        <td>{names.get(task.assigneeId) ?? "Akun tidak aktif"}</td><td>{formattedDate(task.dueDate, true)}</td><td><TaskBadge status={task.status} dueDate={task.dueDate} /></td>
        <td>{jira?.issueUrl ? <a className="text-link" href={jira.issueUrl} target="_blank" rel="noreferrer">{jira.issueKey}</a> : "—"}</td></tr>)}
      {!rows.length && <tr><td colSpan={5}>Tidak ada tugas untuk filter ini.</td></tr>}
    </tbody></table></ScrollTable>
  </>;
}

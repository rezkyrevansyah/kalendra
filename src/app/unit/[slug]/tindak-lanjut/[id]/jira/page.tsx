import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/agenda/ui";
import { adminWorkspace } from "@/auth/server";
import { taskDetail } from "@/follow-up/data";
import { createJiraIssue } from "@/jira/actions";
import { jiraAssignees, jiraBoards, jiraIssueTypes, jiraProjects, jiraSites, type JiraAssignee, type JiraBoard, type JiraIssueType, type JiraProject, type JiraSite } from "@/jira/client";
import { jiraAccess } from "@/jira/oauth";
import { ActionForm } from "@/ui/action-form";
import { JiraDestinationForm } from "@/jira/destination-form";

export default async function IssuePage({ params, searchParams }: PageProps<"/unit/[slug]/tindak-lanjut/[id]/jira">) {
  const [{ slug, id }, query] = await Promise.all([params, searchParams]);
  const { unit } = await adminWorkspace(slug);
  const row = await taskDetail(unit.id, id);
  if (!row) notFound();
  const { task, agenda, jira } = row;
  const base = "/unit/" + slug;
  const self = base + "/tindak-lanjut/" + id + "/jira";
  const access = await jiraAccess(unit.id).catch(() => undefined);
  const reconcile = jira && ["unknown", "creating"].includes(jira.state);
  let sites: JiraSite[] = [];
  let boards: JiraBoard[] = [];
  let projects: JiraProject[] = [];
  let types: JiraIssueType[] = [];
  let assignees: JiraAssignee[] = [];
  let selectedSite: JiraSite | undefined;
  let board: JiraBoard | undefined;
  let project: JiraProject | undefined;
  let failed = false;
  const q = typeof query.cari === "string" ? query.cari.slice(0, 100) : "";
  if (access && !jira?.issueKey && !reconcile) {
    try {
      sites = await jiraSites(access);
      selectedSite = sites.find((site) => site.id === query.site) ?? (sites.length === 1 ? sites[0] : undefined);
      if (selectedSite) {
        boards = await jiraBoards(access, selectedSite.id);
        board = boards.find((entry) => String(entry.id) === query.board) ?? (boards.length === 1 ? boards[0] : undefined);
        if (board) {
          projects = await jiraProjects(access, selectedSite.id, board.id);
          project = projects.find((entry) => entry.key === query.project) ?? (projects.length === 1 ? projects[0] : undefined);
          if (project) [types, assignees] = await Promise.all([
            jiraIssueTypes(access, selectedSite.id, project.key), jiraAssignees(access, selectedSite.id, project.key, { query: q }),
          ]);
        }
      }
    } catch { failed = true; }
  }
  const activeAssignees = assignees.filter((entry) => entry.active);
  const issueForm = !failed && selectedSite && board && project && (types.length && activeAssignees.length
    ? <ActionForm label="Buat issue" action={createJiraIssue.bind(null, slug, id)}>
      <input type="hidden" name="cloud" value={selectedSite.id} /><input type="hidden" name="board" value={board.id} /><input type="hidden" name="project" value={project.key} />
      <label>Jenis issue<select name="issueType" required defaultValue=""><option value="">Pilih jenis issue</option>{types.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
      <label>Assignee<select name="assignee" required defaultValue=""><option value="">Pilih assignee</option>{activeAssignees.map((entry) => <option key={entry.accountId} value={entry.accountId}>{entry.displayName}</option>)}</select></label>
    </ActionForm>
    : <p className="muted">{types.length ? "Tidak ada assignee yang cocok. Ubah kata kunci lalu muat pilihan." : "Project ini belum memiliki jenis issue yang dapat dibuat."}</p>);
  return <>
    <PageTitle title="Buat issue di Jira" subtitle={task.title + " / Jira Cloud"} />
    <div className="editor-layout">
      <section className="panel detail-panel form-stack"><h2>Tujuan issue</h2>
        {jira?.issueUrl && <p><a className="text-link" href={jira.issueUrl} target="_blank" rel="noreferrer">{jira.issueKey}</a> · {jira.state === "done" ? "Tercatat di backlog" : "Penempatan backlog perlu diperiksa"}</p>}
        {jira?.detail && <p className="notice" role="status">{jira.detail}</p>}
        {!access ? <div><p className="muted">Akun Jira belum terhubung atau perlu diotorisasi ulang.</p><Link className="button primary" href={base + "/pengaturan/integrasi"}>Buka integrasi</Link></div>
          : jira?.state === "done" ? null
            : jira?.issueKey || reconcile ? <ActionForm label={jira.issueKey ? "Coba lagi penempatan" : "Periksa hasil pembuatan"}
              action={createJiraIssue.bind(null, slug, id)} />
              : <>
                {failed && <p className="error" role="alert">Tujuan Jira belum dapat dimuat. Periksa izin akun dan pengaturan OAuth.</p>}
                {!failed && !sites.length && <p className="muted">Akun ini belum memiliki site Jira yang dapat diakses.</p>}
                {!!sites.length && <JiraDestinationForm action={self} issueForm={issueForm}>
                  <div className="filter-row">
                    <label>Site<select name="site" defaultValue={selectedSite?.id ?? ""}><option value="">Pilih site</option>{sites.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
                    {selectedSite && <label>Board<select name="board" defaultValue={board?.id ?? ""}><option value="">Pilih board Scrum</option>{boards.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>}
                    {board && <label>Project<select name="project" defaultValue={project?.key ?? ""}><option value="">Pilih project</option>{projects.map((entry) => <option key={entry.key} value={entry.key}>{entry.name}</option>)}</select></label>}
                  </div>
                  {project && <label>Cari assignee<input name="cari" type="search" maxLength={100} defaultValue={q} /></label>}
                  {selectedSite && !boards.length && !failed && <p className="muted">Tidak ada board Scrum yang bisa diakses pada site ini.</p>}
                  {board && !projects.length && !failed && <p className="muted">Tidak ada project yang bisa dipilih pada board ini.</p>}
                </JiraDestinationForm>}
              </>}
      </section>
      <aside className="panel detail-panel form-stack"><h2>{task.title}</h2><p className="preserve-lines">{task.expected}</p>
        <Link className="text-link" href={base + "/agenda/" + agenda.id}>Agenda asal · {agenda.title}</Link>
        <div><Link className="button" href={base + "/tindak-lanjut/" + id}>Kembali ke tugas</Link></div>
      </aside>
    </div>
  </>;
}

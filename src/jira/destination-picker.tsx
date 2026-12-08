import { ActionForm } from "@/ui/action-form";
import { jiraBoards, jiraIssueTypes, jiraProjects, jiraSites, type JiraBoard, type JiraIssueType, type JiraProject, type JiraSite } from "./client";
import { saveJiraDestination } from "./actions";
import { jiraDestination } from "./destination";
import { JiraDestinationForm } from "./destination-form";
import { jiraAccess } from "./oauth";

const text = (value: unknown) => typeof value === "string" ? value : undefined;

// Admin memilih site, board, project, dan jenis issue sekali. Detail agenda memakai pilihan ini untuk semua issue.
export async function JiraDestinationPicker({ slug, unitId, path, query }: {
  slug: string; unitId: string; path: string; query: Record<string, string | string[] | undefined>;
}) {
  const [saved, access] = await Promise.all([jiraDestination(unitId), jiraAccess(unitId).catch(() => undefined)]);
  if (!access) return <p className="muted">Akun Jira perlu dihubungkan ulang sebelum tujuan issue dipilih.</p>;
  let sites: JiraSite[] = [];
  let boards: JiraBoard[] = [];
  let projects: JiraProject[] = [];
  let types: JiraIssueType[] = [];
  let site: JiraSite | undefined;
  let board: JiraBoard | undefined;
  let project: JiraProject | undefined;
  let failed = false;
  try {
    sites = await jiraSites(access);
    site = sites.find((entry) => entry.id === (text(query.site) ?? saved?.cloudId)) ?? (sites.length === 1 ? sites[0] : undefined);
    if (site) {
      boards = await jiraBoards(access, site.id);
      board = boards.find((entry) => String(entry.id) === (text(query.board) ?? String(saved?.boardId ?? ""))) ?? (boards.length === 1 ? boards[0] : undefined);
    }
    if (site && board) {
      projects = await jiraProjects(access, site.id, board.id);
      project = projects.find((entry) => entry.key === (text(query.project) ?? saved?.projectKey)) ?? (projects.length === 1 ? projects[0] : undefined);
    }
    if (site && project) types = await jiraIssueTypes(access, site.id, project.key);
  } catch { failed = true; }

  const saveForm = site && board && project && (types.length
    ? <ActionForm label="Simpan tujuan" action={saveJiraDestination.bind(null, slug)}>
      <input type="hidden" name="cloud" value={site.id} /><input type="hidden" name="board" value={board.id} /><input type="hidden" name="project" value={project.key} />
      <label>Jenis issue<select name="issueType" required defaultValue={saved?.projectKey === project.key ? saved.issueTypeId : ""}>
        <option value="">Pilih jenis issue</option>{types.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
    </ActionForm>
    : <p className="muted">Project ini belum memiliki jenis issue yang dapat dibuat.</p>);

  return <div className="form-stack">
    {failed && <p className="error" role="alert">Pilihan Jira belum dapat dimuat. Periksa izin akun dan pengaturan OAuth.</p>}
    {!failed && !sites.length && <p className="muted">Akun ini belum memiliki site Jira yang dapat diakses.</p>}
    {!!sites.length && <JiraDestinationForm action={path} issueForm={saveForm}>
      <div className="filter-row">
        <label>Site<select name="site" defaultValue={site?.id ?? ""}><option value="">Pilih site</option>{sites.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
        {site && <label>Board<select name="board" defaultValue={board?.id ?? ""}><option value="">Pilih board Scrum</option>{boards.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>}
        {board && <label>Project<select name="project" defaultValue={project?.key ?? ""}><option value="">Pilih project</option>{projects.map((entry) => <option key={entry.key} value={entry.key}>{entry.name}</option>)}</select></label>}
      </div>
      {site && !boards.length && !failed && <p className="muted">Tidak ada board Scrum yang bisa diakses pada site ini.</p>}
      {board && !projects.length && !failed && <p className="muted">Tidak ada project yang bisa dipilih pada board ini.</p>}
    </JiraDestinationForm>}
  </div>;
}

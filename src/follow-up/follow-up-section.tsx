import { ExternalLink, StickyNote, Trash2 } from "lucide-react";
import { ActionForm } from "@/ui/action-form";
import { reconcileFollowUp } from "@/jira/actions";
import { JiraIcon } from "@/jira/jira-icon";
import { addNote, deleteNote } from "./actions";
import type { listFollowUps } from "./data";

type Item = Awaited<ReturnType<typeof listFollowUps>>[number];

const written = (date: Date) => new Date(date).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) + " WIB";

function ItemRow({ item, slug, agendaId, canWrite, isAdmin }: { item: Item; slug: string; agendaId: string; canWrite: boolean; isAdmin: boolean }) {
  if (item.kind === "note") return <li className="follow-up-item">
    <StickyNote size={16} aria-hidden />
    <div><strong>{item.title}</strong>{item.body && <p className="preserve-lines">{item.body}</p>}<small className="muted">{written(item.createdAt)}</small></div>
    {canWrite && <form action={deleteNote.bind(null, slug, agendaId, item.id)}>
      <button className="icon-button" aria-label={"Hapus catatan " + item.title} title="Hapus catatan"><Trash2 size={15} /></button></form>}
  </li>;
  return <li className="follow-up-item">
    <span className="jira-mark" aria-hidden><JiraIcon size={14} /></span>
    <div>
      <strong>{item.title}</strong>
      <p className="muted">
        {item.issueUrl ? <a className="text-link" href={item.issueUrl} target="_blank" rel="noreferrer">{item.issueKey}<ExternalLink size={12} aria-hidden /></a> : "Menunggu konfirmasi Jira"}
        {item.assigneeName && " · Assignee " + item.assigneeName}
      </p>
      <small className="muted">Dibuat {written(item.createdAt)}</small>
      {item.detail && <p className="notice" role="status">{item.detail}</p>}
      {item.state === "unknown" && isAdmin && <ActionForm secondary label="Periksa hasil" action={reconcileFollowUp.bind(null, slug, item.id)} />}
    </div>
  </li>;
}

export function FollowUpSection({ slug, agendaId, items, canWrite, isAdmin }: {
  slug: string; agendaId: string; items: Item[]; canWrite: boolean; isAdmin: boolean;
}) {
  return <section className="panel detail-panel form-stack" aria-labelledby="judul-tindak-lanjut"><h2 id="judul-tindak-lanjut">Tindak lanjut</h2>
    {items.length
      ? <ul className="follow-up-list">{items.map((item) => <ItemRow key={item.id} item={item} slug={slug} agendaId={agendaId} canWrite={canWrite} isAdmin={isAdmin} />)}</ul>
      : <p className="muted">Belum ada tindak lanjut. Tambahkan catatan{isAdmin ? " atau buat issue Jira lewat tombol di bagian atas halaman" : ""}.</p>}
    {canWrite && <details className="follow-up-add"><summary className="button">Tambah catatan</summary>
      <ActionForm label="Simpan catatan" action={addNote.bind(null, slug, agendaId)}>
        <label>Judul<input name="title" maxLength={200} required /></label>
        <label>Keterangan<textarea name="body" rows={3} maxLength={4000} /></label>
      </ActionForm></details>}
  </section>;
}

"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { createFollowUpIssue, type IssueState } from "@/jira/actions";
import { AssigneePicker } from "@/jira/assignee-picker";
import { JiraIcon } from "@/jira/jira-icon";
import { SuccessDialog } from "@/ui/success-dialog";

// Tombol bergaya Jira yang membuka pop-up form issue. Setelah berhasil, muncul dialog berhasil dan pengguna tetap di halaman.
export function JiraIssueDialog({ slug, agendaId, ready, agendaListHref, integrationHref }: {
  slug: string; agendaId: string; ready: boolean; agendaListHref: string; integrationHref: string;
}) {
  const [state, submit, pending] = useActionState(createFollowUpIssue.bind(null, slug, agendaId), null as IssueState);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const created = state && "created" in state ? state.created : undefined;

  useEffect(() => {
    if (!created) return;
    dialog.current?.close();
    form.current?.reset();
  }, [created]);

  return <>
    <button type="button" className="jira-button" onClick={() => dialog.current?.showModal()}>
      <JiraIcon size={20} /><span>Buat issue Jira</span>
    </button>
    <dialog ref={dialog} className="form-dialog" aria-labelledby="judul-issue-jira">
      <div className="dialog-header">
        <span className="jira-badge"><JiraIcon size={22} /></span>
        <div><h2 id="judul-issue-jira">Buat issue Jira</h2><p className="muted">Issue dibuat di backlog board dan ditugaskan ke anggota Jira.</p></div>
        <button type="button" className="icon-button" aria-label="Tutup" onClick={() => dialog.current?.close()}><X size={16} /></button>
      </div>
      {ready ? <form ref={form} className="form-stack" action={submit} onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => submit(data));
      }}>
        <label>Judul issue<input name="title" maxLength={200} required /></label>
        <label>Deskripsi<textarea name="description" rows={4} maxLength={4000} /></label>
        <AssigneePicker slug={slug} />
        {state && "error" in state && <p className="error" role="alert">{state.error}</p>}
        <div className="form-actions">
          <button type="button" className="button" onClick={() => dialog.current?.close()}>Batal</button>
          <button className="jira-button" disabled={pending}><JiraIcon size={18} /><span>{pending ? "Membuat issue…" : "Buat issue"}</span></button>
        </div>
      </form> : <div className="form-stack">
        <p className="muted">Tujuan Jira belum diatur. Pilih site, board, project, dan jenis issue sekali di Pengaturan Integrasi.</p>
        <div><Link className="button primary" href={integrationHref}>Buka Integrasi</Link></div>
      </div>}
    </dialog>
    <SuccessDialog token={created ?? null} title="Issue Jira dibuat"
      message={created && <>Issue <strong>{created.key}</strong> sudah masuk ke Jira dan tercatat di riwayat tindak lanjut agenda ini.</>}
      actions={<>
        {created && <a className="jira-button" href={created.url} target="_blank" rel="noreferrer"><JiraIcon size={18} /><span>Buka {created.key} di Jira</span></a>}
        <Link className="button primary" href={agendaListHref}>Ke menu agenda</Link>
      </>} />
  </>;
}

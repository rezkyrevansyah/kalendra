"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import type { PublishState } from "@/telegram/actions";
import { playSuccessChime } from "@/telegram/success-chime";

export function SendForm({ action, historyHref, children }: {
  action: (state: PublishState, form: FormData) => Promise<PublishState>;
  historyHref: string;
  children: React.ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, null);
  const dialog = useRef<HTMLDialogElement>(null);
  const sent = state !== null && "sent" in state;

  useEffect(() => {
    if (!sent) return;
    dialog.current?.showModal();
    playSuccessChime();
  }, [state, sent]);

  return <>
    <form action={submit} className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      startTransition(() => submit(form));
    }}>
      {children}
      {state && "error" in state && <p className="error" role="alert">{state.error}</p>}
      <div><button className="button primary" disabled={pending}>{pending ? "Mengirim…" : "Kirim ke Telegram"}</button></div>
    </form>
    <dialog ref={dialog} className="success-dialog" aria-labelledby="judul-berhasil">
      <svg className="success-check" viewBox="0 0 52 52" aria-hidden="true">
        <circle className="success-check-ring" cx="26" cy="26" r="24" />
        <path className="success-check-mark" d="M15 27.5l8 8 15-17" />
      </svg>
      <h2 id="judul-berhasil">Agenda terkirim</h2>
      <p className="muted">Pesan sudah masuk ke grup Telegram. Kamu masih bisa mengirim lagi dari halaman ini.</p>
      <div className="success-actions">
        <Link className="button primary" href={historyHref}>Lihat riwayat publikasi</Link>
        <button type="button" className="button" onClick={() => dialog.current?.close()}>Tutup</button>
      </div>
    </dialog>
  </>;
}

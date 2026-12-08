"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import type { PublishState } from "@/telegram/actions";
import { SuccessDialog } from "@/ui/success-dialog";

export function SendForm({ action, historyHref, children }: {
  action: (state: PublishState, form: FormData) => Promise<PublishState>;
  historyHref: string;
  children: React.ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, null);
  const sent = state !== null && "sent" in state;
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
    <SuccessDialog token={sent ? state : null} title="Agenda terkirim"
      message="Pesan sudah masuk ke grup Telegram. Kamu masih bisa mengirim lagi dari halaman ini."
      actions={<Link className="button primary" href={historyHref}>Lihat riwayat publikasi</Link>} />
  </>;
}

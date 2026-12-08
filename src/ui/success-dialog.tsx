"use client";

import { useEffect, useRef } from "react";
import { playSuccessChime } from "@/ui/success-chime";

// Dialog berhasil dengan centang beranimasi dan suara. Terbuka setiap `token` berubah menjadi nilai yang bukan null.
export function SuccessDialog({ token, title, message, actions }: {
  token: unknown; title: string; message: React.ReactNode; actions?: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!token) return;
    dialog.current?.showModal();
    playSuccessChime();
  }, [token]);
  return <dialog ref={dialog} className="success-dialog" aria-labelledby="judul-berhasil">
    <svg className="success-check" viewBox="0 0 52 52" aria-hidden="true">
      <circle className="success-check-ring" cx="26" cy="26" r="24" />
      <path className="success-check-mark" d="M15 27.5l8 8 15-17" />
    </svg>
    <h2 id="judul-berhasil">{title}</h2>
    <p className="muted">{message}</p>
    <div className="success-actions">
      {actions}
      <button type="button" className="button" onClick={() => dialog.current?.close()}>Tutup</button>
    </div>
  </dialog>;
}

"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";

// Pengganti window.confirm. Terbuka selama `open` benar; Esc, Batal, atau klik latar memanggil onCancel.
export function ConfirmDialog({ open, title, message, confirmLabel, tone = "neutral", pending = false, onConfirm, onCancel }: {
  open: boolean; title: string; message: React.ReactNode; confirmLabel: string;
  tone?: "neutral" | "danger"; pending?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  const Icon = tone === "danger" ? AlertTriangle : HelpCircle;
  return <dialog ref={dialog} className="confirm-dialog" aria-labelledby="judul-konfirmasi" onCancel={(event) => { event.preventDefault(); onCancel(); }}
    onClick={(event) => { if (event.target === dialog.current) onCancel(); }}>
    <span className={"confirm-icon " + tone} aria-hidden="true"><Icon size={22} /></span>
    <h2 id="judul-konfirmasi">{title}</h2>
    <p className="muted">{message}</p>
    <div className="confirm-actions">
      <button type="button" className="button" onClick={onCancel} disabled={pending}>Batal</button>
      <button type="button" className={"button " + (tone === "danger" ? "danger-solid" : "primary")} onClick={onConfirm} disabled={pending} autoFocus>{confirmLabel}</button>
    </div>
  </dialog>;
}

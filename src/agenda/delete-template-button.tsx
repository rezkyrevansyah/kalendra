"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteTemplate, deleteTemplateInList } from "@/agenda/actions";
import { ConfirmDialog } from "@/ui/confirm-dialog";

// `compact` dipakai di baris tabel (hanya ikon) dan memuat ulang daftar; tanpa itu, kembali ke daftar setelah hapus.
export function DeleteTemplateButton({ slug, id, name, compact = false }: { slug: string; id: string; name: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return <>
    <button type="button" disabled={pending} title="Hapus template" aria-label={"Hapus template " + name}
      className={compact ? "icon-button danger-icon" : "button danger"} onClick={() => setOpen(true)}>
      <Trash2 size={compact ? 15 : 16} />{!compact && "Hapus template"}
    </button>
    <ConfirmDialog open={open} tone="danger" pending={pending} title="Hapus template ini?" confirmLabel={pending ? "Menghapus…" : "Ya, hapus"}
      message={<>Template <strong>{name}</strong> akan dihapus. Agenda yang sudah dibuat dari template ini tidak ikut berubah. Tindakan ini tidak bisa dibatalkan.</>}
      onCancel={() => setOpen(false)}
      onConfirm={() => startTransition(async () => { await (compact ? deleteTemplateInList : deleteTemplate)(slug, id); setOpen(false); })} />
  </>;
}

"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteAgenda, deleteAgendaInList } from "@/agenda/actions";
import { ConfirmDialog } from "@/ui/confirm-dialog";

// Hapus bersifat permanen, jadi selalu minta konfirmasi. `compact` dipakai di baris tabel (hanya ikon).
export function DeleteAgendaButton({ slug, id, title, compact = false }: { slug: string; id: string; title: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return <>
    <button type="button" disabled={pending} title="Hapus agenda" aria-label={"Hapus agenda " + title}
      className={compact ? "icon-button danger-icon" : "button danger"} onClick={() => setOpen(true)}>
      <Trash2 size={compact ? 15 : 16} />{!compact && (pending ? "Menghapus…" : "Hapus agenda")}
    </button>
    <ConfirmDialog open={open} tone="danger" pending={pending} title="Hapus agenda ini?" confirmLabel={pending ? "Menghapus…" : "Ya, hapus"}
      message={<>Agenda <strong>{title}</strong> beserta hasil kegiatan, tindak lanjut, dan lampirannya akan terhapus. Issue Jira yang sudah dibuat tetap ada di Jira. Tindakan ini tidak bisa dibatalkan.</>}
      onCancel={() => setOpen(false)}
      onConfirm={() => startTransition(() => compact ? deleteAgendaInList(slug, id) : deleteAgenda(slug, id))} />
  </>;
}

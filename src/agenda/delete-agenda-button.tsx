"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteAgenda, deleteAgendaInList } from "@/agenda/actions";

// Hapus bersifat permanen, jadi selalu minta konfirmasi. `compact` dipakai di baris tabel (hanya ikon).
export function DeleteAgendaButton({ slug, id, title, compact = false }: { slug: string; id: string; title: string; compact?: boolean }) {
  const [pending, startTransition] = useTransition();
  return <button type="button" disabled={pending} title="Hapus agenda" aria-label={"Hapus agenda " + title}
    className={compact ? "icon-button danger-icon" : "button danger"}
    onClick={() => {
      if (!window.confirm("Hapus agenda \"" + title + "\"? Hasil kegiatan, tindak lanjut, dan lampiran agenda ini ikut terhapus. Issue Jira yang sudah dibuat tetap ada di Jira. Tindakan ini tidak bisa dibatalkan.")) return;
      startTransition(() => compact ? deleteAgendaInList(slug, id) : deleteAgenda(slug, id));
    }}><Trash2 size={compact ? 15 : 16} />{!compact && (pending ? "Menghapus…" : "Hapus agenda")}</button>;
}

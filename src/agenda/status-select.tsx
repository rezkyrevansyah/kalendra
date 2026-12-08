"use client";

import { useState, useTransition } from "react";
import { setAgendaStatus } from "@/agenda/actions";

// Pilihan status di tabel agenda. Perubahan bersifat final, jadi selalu minta konfirmasi dulu.
export function StatusSelect({ slug, id, title, canCancel }: { slug: string; id: string; title: string; canCancel: boolean }) {
  const [value, setValue] = useState("terjadwal");
  const [pending, startTransition] = useTransition();
  return <select className="status-select" aria-label={"Ubah status " + title} value={value} disabled={pending}
    onChange={(event) => {
      const next = event.target.value;
      if (next === "terjadwal") return;
      const message = next === "terlaksana"
        ? "Tandai agenda ini terlaksana? Setelah itu hasil dan tindak lanjut bisa dicatat, dan status tidak bisa dikembalikan."
        : "Batalkan agenda ini? Status tidak bisa dikembalikan.";
      if (!window.confirm(message)) return;
      setValue(next);
      startTransition(() => setAgendaStatus(slug, id, next as "terlaksana" | "batal"));
    }}>
    <option value="terjadwal">Terjadwal</option>
    <option value="terlaksana">Terlaksana</option>
    {canCancel && <option value="batal">Batal</option>}
  </select>;
}

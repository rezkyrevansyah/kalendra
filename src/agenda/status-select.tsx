"use client";

import { useState, useTransition } from "react";
import { setAgendaStatus } from "@/agenda/actions";
import { ConfirmDialog } from "@/ui/confirm-dialog";

type Target = "terlaksana" | "batal";

const copy: Record<Target, { title: string; message: string; confirm: string; tone: "neutral" | "danger" }> = {
  terlaksana: { title: "Tandai agenda terlaksana?", message: "Setelah itu hasil dan tindak lanjut bisa dicatat, dan status tidak bisa dikembalikan.", confirm: "Ya, terlaksana", tone: "neutral" },
  batal: { title: "Batalkan agenda ini?", message: "Status agenda menjadi batal dan tidak bisa dikembalikan.", confirm: "Ya, batalkan", tone: "danger" },
};

// Pilihan status di tabel agenda. Perubahan bersifat final, jadi selalu minta konfirmasi dulu.
export function StatusSelect({ slug, id, title, canCancel }: { slug: string; id: string; title: string; canCancel: boolean }) {
  const [value, setValue] = useState("terjadwal");
  const [target, setTarget] = useState<Target>();
  const [pending, startTransition] = useTransition();
  const shown = copy[target ?? "terlaksana"];
  return <>
    <select className="status-select" aria-label={"Ubah status " + title} value={value} disabled={pending}
      onChange={(event) => { if (event.target.value !== "terjadwal") setTarget(event.target.value as Target); }}>
      <option value="terjadwal">Terjadwal</option>
      <option value="terlaksana">Terlaksana</option>
      {canCancel && <option value="batal">Batal</option>}
    </select>
    <ConfirmDialog open={!!target} tone={shown.tone} pending={pending} title={shown.title} message={<><strong>{title}</strong>. {shown.message}</>} confirmLabel={shown.confirm}
      onCancel={() => setTarget(undefined)}
      onConfirm={() => {
        if (!target) return;
        const next = target;
        setValue(next);
        setTarget(undefined);
        startTransition(() => setAgendaStatus(slug, id, next));
      }} />
  </>;
}

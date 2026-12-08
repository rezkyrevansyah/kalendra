"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { agendas, locations, participants, templates } from "@/db/schema";

export type ActivitySource = typeof agendas.$inferSelect | typeof templates.$inferSelect;

export function activityValues(source?: ActivitySource) {
  return {
    title: source?.title ?? "", kind: source?.kind ?? "daring",
    startTime: source?.startTime?.slice(0, 5) ?? "", endTime: source?.endTime?.slice(0, 5) ?? "",
    meetingUrl: source?.meetingUrl ?? "", locationId: source?.locationId ?? "", room: source?.room ?? "",
    participantIds: source?.participantIds ?? [],
  };
}

export type ActivityValues = ReturnType<typeof activityValues>;
export type ActivityDirectory = {
  base: string;
  directory: (typeof participants.$inferSelect)[];
  venues: (typeof locations.$inferSelect)[];
};

export function ActivityFields({ base, directory, venues, fields, onChange, prefix = "", titleId, templateMode = false }: ActivityDirectory & {
  fields: ActivityValues;
  onChange: (values: ActivityValues) => void;
  prefix?: string;
  titleId?: string;
  templateMode?: boolean;
}) {
  const router = useRouter();
  const [refreshing, refresh] = useTransition();
  const [hours, minutes] = fields.startTime.split(":").map(Number);
  const startMinute = hours * 60 + minutes;
  const durations = [30, 60, 90].filter((duration) => startMinute + duration < 1440);

  function field<K extends keyof ActivityValues>(key: K, value: ActivityValues[K]) {
    onChange({ ...fields, [key]: value });
  }

  function directoryTools(label: string, path: string) {
    return <div className="editor-choices">
      <Link className="text-link" target="_blank" rel="noreferrer" href={path}>{label} (tab baru)</Link>
      <button type="button" className="text-link" aria-label={`Muat ulang pilihan setelah ${label.toLowerCase()}`} disabled={refreshing} onClick={() => refresh(() => router.refresh())}>
        {refreshing ? "Memuat…" : "Muat ulang pilihan"}
      </button>
    </div>;
  }

  const chosen = directory.filter(({ id }) => fields.participantIds.includes(id)).map(({ name }) => name);
  return <>
    <div className="fields-grid">
      <label>Judul agenda<input id={titleId} name={prefix + "title"} value={fields.title} onChange={(event) => field("title", event.target.value)} maxLength={160} required /></label>
      <label>Jenis kegiatan<select name={prefix + "kind"} value={fields.kind} onChange={(event) => field("kind", event.target.value as ActivityValues["kind"])}>
        <option value="daring">Daring</option><option value="luring">Luring</option><option value="hibrida">Hibrida</option>
      </select></label>
    </div>
    <div className="fields-grid">
      <label>{templateMode ? "Jam mulai" : "Jam mulai (WIB)"}<input className="time-field" type="time" name={prefix + "startTime"} value={fields.startTime} onChange={(event) => field("startTime", event.target.value)} /></label>
      <label>{templateMode ? "Jam selesai" : "Jam selesai (WIB)"}<input className="time-field" type="time" name={prefix + "endTime"} value={fields.endTime} onChange={(event) => field("endTime", event.target.value)} /></label>
    </div>
    {durations.length > 0 ? <div className="editor-choices" role="group" aria-label="Isi jam selesai berdasarkan durasi">{durations.map((duration) => {
      const finish = startMinute + duration;
      const time = `${String(Math.floor(finish / 60)).padStart(2, "0")}:${String(finish % 60).padStart(2, "0")}`;
      return <button key={duration} type="button" className="button date-choice" aria-pressed={fields.endTime === time}
        onClick={() => field("endTime", time)}>{duration} menit</button>;
    })}</div> : !fields.startTime && <p className="muted">Kosongkan kedua jam untuk kegiatan seharian.</p>}
    {fields.kind !== "daring" && <div className="fields-grid">
      <div className="editor-field"><label>Lokasi<select name={prefix + "locationId"} value={fields.locationId} onChange={(event) => field("locationId", event.target.value)} required>
        <option value="">Pilih lokasi</option>{venues.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>{directoryTools("Tambah lokasi", `${base}/lokasi/baru`)}</div>
      <label>Detail ruangan (opsional)<input name={prefix + "room"} value={fields.room} onChange={(event) => field("room", event.target.value)} maxLength={120} /></label>
    </div>}
    <div className="fields-grid">
      {fields.kind !== "luring" && <label>Link rapat<input name={prefix + "meetingUrl"} type="url" value={fields.meetingUrl} onChange={(event) => field("meetingUrl", event.target.value)} placeholder="https://meet.google.com/…" required /></label>}
      <fieldset className="participant-control">
        <legend>{templateMode ? "Grup peserta" : "Peserta"}</legend>
        <details className="dropdown"><summary className="input-summary"><span>{chosen.join(", ") || "Pilih peserta"}</span><ChevronDown size={13} /></summary>
          <div className="dropdown-panel participant-options">{directory.length ? directory.map(({ id, name, kind }) =>
            <label key={id}><input type="checkbox" name={prefix + "participantIds"} value={id} checked={fields.participantIds.includes(id)}
              onChange={(event) => field("participantIds", event.target.checked ? [...fields.participantIds, id] : fields.participantIds.filter((value) => value !== id))} />{name}<small>{kind}</small></label>) :
            <p className="muted">Belum ada peserta tersimpan.</p>}</div>
        </details>
        {directoryTools("Kelola peserta", `${base}/peserta`)}
      </fieldset>
    </div>
  </>;
}

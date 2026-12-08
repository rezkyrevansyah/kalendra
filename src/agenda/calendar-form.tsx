"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { formattedDate } from "./dates";
import { calendarLink } from "./calendar-link";

export function CalendarForm({ title, date, start, end, location, back }: {
  title: string; date: string; start: string; end: string; location?: string; back: string;
}) {
  const [allDay, setAllDay] = useState(!start);
  const [error, setError] = useState(false);
  return <form className="form-stack focused-form" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const url = calendarLink({
      title, date, allDay, start: String(data.get("start") ?? ""), end: String(data.get("end") ?? ""),
      location, agendaUrl: new URL(back, window.location.origin).href,
    });
    if (!url) {
      setError(true);
      return;
    }
    setError(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }}>
    <section className="panel form-stack">
      <h2>Waktu kegiatan</h2>
      <label>Judul<input value={title} readOnly /></label>
      <label>Tanggal<input value={formattedDate(date)} readOnly /></label>
      <div className="fields-grid">
        <label>Jam mulai (WIB)<input className="time-field" name="start" type="time" defaultValue={start} required={!allDay} disabled={allDay} /></label>
        <label>Jam selesai (WIB)<input className="time-field" name="end" type="time" defaultValue={end} required={!allDay} disabled={allDay} /></label>
      </div>
      <label>Jenis acara<select value={allDay ? "all-day" : "timed"}
        onChange={(event) => { setAllDay(event.target.value === "all-day"); setError(false); }}>
        <option value="timed">Dengan jam</option><option value="all-day">Sepanjang hari</option>
      </select></label>
    </section>
    {error && <p className="form-error" role="alert">Jam selesai harus setelah jam mulai.</p>}
    <div className="form-actions"><Link href={back} className="button">Batal</Link>
      <button className="button primary"><Check size={16} />Buka Google Calendar</button></div>
  </form>;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { calendarMonth, formattedDate, today } from "./dates";
import { maxAgendaBatch } from "./validation";

const list = new Intl.ListFormat("id-ID", { type: "conjunction" });

function dateLabel(dates: string[]) {
  if (!dates.length) return "";
  const displayDates = dates.map((day) => formattedDate(day).split(", ").at(-1) ?? day);
  if (dates.every((value) => value.slice(0, 7) === dates[0].slice(0, 7))) {
    return `${list.format(dates.map((value) => String(Number(value.slice(8)))))} ${displayDates[0].replace(/^\d+ /, "")}`;
  }
  return list.format(displayDates);
}

export function DatePicker({ dates, single, cancel, confirm, canAdd }: {
  dates: string[]; single: boolean; cancel: () => void; confirm: (days: string[]) => void;
  canAdd?: (day: string, selected: string[]) => boolean;
}) {
  const [month, setMonth] = useState((dates[0] || today()).slice(0, 7));
  const [selected, setSelected] = useState(dates);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const { caption, days, previous, next } = calendarMonth(month);
  return <section className="panel date-picker">
    <div className="section-heading"><h2 ref={heading} tabIndex={-1} aria-live="polite">{caption}</h2><div className="calendar-navigation">
      <button className="icon-button" type="button" aria-label="Bulan sebelumnya" disabled={previous === month} onClick={() => setMonth(previous)}><ChevronLeft size={16} /></button>
      <button className="icon-button" type="button" aria-label="Bulan berikutnya" disabled={next === month} onClick={() => setMonth(next)}><ChevronRight size={16} /></button>
    </div></div>
    <div className="calendar-grid">
      {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
      {days.map((day, index) => day ? <button key={day} type="button" aria-label={formattedDate(day, true)} aria-pressed={selected.includes(day)}
        disabled={!single && !selected.includes(day) && (selected.length >= maxAgendaBatch || canAdd?.(day, selected) === false)}
        onClick={() => setSelected((current) => single ? [day] : current.includes(day) ? current.filter((date) => date !== day) : [...current, day].sort())}>{Number(day.slice(8))}</button> : <span className="calendar-empty" key={index} />)}
    </div>
    <p className="muted">{selected.length} tanggal dipilih{selected.length ? `: ${dateLabel(selected)}` : ""}.</p>
    <div className="form-actions"><button className="button" type="button" onClick={cancel}>Batal</button>
      <button className="button primary" type="button" disabled={!selected.length} onClick={() => confirm(selected)}><Check size={16} />Gunakan {selected.length} tanggal</button></div>
  </section>;
}

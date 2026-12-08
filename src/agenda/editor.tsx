"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import type { templates } from "@/db/schema";
import type { FormState } from "./actions";
import { ActivityFields, activityValues, type ActivityDirectory, type ActivitySource, type ActivityValues } from "./activity-fields";
import { AttachmentPicker, type EditorAttachment } from "./attachment-picker";
import { formattedDate, formattedShortDate, isoDate, shiftDate, today, week } from "./dates";
import { DatePicker } from "./date-picker";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { maxAgendaBatch } from "./validation";

type Template = typeof templates.$inferSelect;
type Draft = { id: number; fields: ActivityValues; templateId?: string };
type EditorProps = ActivityDirectory & {
  save: (state: FormState, form: FormData) => Promise<FormState>;
  templates: Template[];
  source?: ActivitySource;
  date?: string;
  mode: "create" | "edit" | "template";
  cancelTo: string;
  attachmentOptions?: { slug: string; existing: EditorAttachment[] };
};

function hasDetails(fields: ActivityValues) {
  return fields.title.trim() || fields.kind !== "daring" || fields.startTime || fields.endTime ||
    fields.meetingUrl || fields.locationId || fields.room.trim() || fields.participantIds.length;
}

export function AgendaEditor({ save, templates, source, date, mode, cancelTo, attachmentOptions, ...directory }: EditorProps) {
  const [state, submit, pending] = useActionState(save, null);
  const initialDate = date ?? today();
  const [dates, setDates] = useState([initialDate]);
  const [shownDate, setShownDate] = useState(initialDate);
  const [fields, setFields] = useState(() => activityValues(source));
  const initialTemplate = templates.find(({ id }) => id === source?.id);
  const [drafts, setDrafts] = useState<Record<string, Draft[]>>(() => ({
    [initialDate]: [{ id: 0, fields: activityValues(source), templateId: initialTemplate?.id }],
  }));
  const [name, setName] = useState(mode === "template" ? (source && "name" in source && source.name) || source?.title || "" : "");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [uploads, setUploads] = useState<number[]>([]);
  const [templateChange, setTemplateChange] = useState<{ day: string; draft: Draft; entry?: Template }>();
  const nextId = useRef(1);
  const calendarButton = useRef<HTMLButtonElement>(null);
  const templateMode = mode === "template";
  const creating = mode === "create";
  const { start, end } = week(shownDate);
  const weekDays = Array.from({ length: 7 }, (_, index) => shiftDate(start, index)).filter(isoDate);
  const extraDates = creating ? dates.filter((day) => day < start || day > end) : dates;
  const countFor = (days: string[]) => days.reduce((total, day) => total + (drafts[day]?.length ?? 1), 0);
  const count = countFor(dates);
  const uploading = creating ? dates.some((day) => drafts[day].some(({ id }) => uploads.includes(id))) : uploads.includes(0);

  function selectDates(days: string[]) {
    if (creating) {
      const newDates = days.filter((day) => !drafts[day]).map((day) => [
        day, [{ id: nextId.current++, fields: activityValues(initialTemplate ? undefined : source) }],
      ]);
      setDrafts((current) => ({ ...current, ...Object.fromEntries(newDates) }));
    }
    setDates(days);
  }

  function toggleDate(day: string) {
    selectDates(dates.includes(day) ? dates.filter((value) => value !== day) : [...dates, day].sort());
  }

  function addAgenda(day: string) {
    const id = nextId.current++;
    setDrafts((current) => ({ ...current, [day]: [...current[day], { id, fields: activityValues() }] }));
    requestAnimationFrame(() => document.getElementById(`agenda-title-${id}`)?.focus());
  }

  function removeAgenda(day: string, id: number) {
    setDrafts((current) => ({ ...current, [day]: current[day].filter((draft) => draft.id !== id) }));
    requestAnimationFrame(() => document.getElementById(`add-agenda-${day}`)?.focus());
  }

  function changeDraft(day: string, id: number, values: ActivityValues) {
    setDrafts((current) => ({ ...current, [day]: current[day].map((draft) => draft.id === id ? { ...draft, fields: values } : draft) }));
  }

  function applyTemplate(day: string, draft: Draft, entry?: Template) {
    setDrafts((current) => ({
      ...current,
      [day]: current[day].map((item) => item.id === draft.id
        ? { ...item, fields: activityValues(entry), templateId: entry?.id }
        : item),
    }));
  }

  // Detail yang sudah diisi tidak boleh tertimpa diam-diam, jadi minta konfirmasi lewat dialog.
  function changeTemplate(day: string, draft: Draft, entry?: Template) {
    if (hasDetails(draft.fields)) setTemplateChange({ day, draft, entry });
    else applyTemplate(day, draft, entry);
  }

  function closeCalendar() {
    setCalendarOpen(false);
    requestAnimationFrame(() => calendarButton.current?.focus());
  }

  function attachments(id: number, prefix = "") {
    return attachmentOptions && <AttachmentPicker {...attachmentOptions} inputName={prefix + "attachmentFileId"} busy={uploads.includes(id)}
      onBusy={(busy) => setUploads((current) => busy ? [...current, id] : current.filter((value) => value !== id))} />;
  }

  const dateSection = !templateMode && <section className="panel form-stack">
    <div className="section-heading"><h2>Tanggal pelaksanaan</h2>
      <button ref={calendarButton} className="text-link" type="button" disabled={pending} onClick={() => setCalendarOpen(true)}>{creating ? "Pilih tanggal lain" : "Pilih tanggal"} <ArrowRight size={13} /></button>
    </div>
    {creating ? <div className="editor-choices week-choices" role="group" aria-label="Tanggal dalam minggu yang dipilih">
      {weekDays.map((day) => <button className="button date-choice" type="button" key={day} aria-pressed={dates.includes(day)}
        aria-label={formattedDate(day, true)} disabled={pending || (!dates.includes(day) && countFor([...dates, day]) > maxAgendaBatch)} onClick={() => toggleDate(day)}>
        {formattedShortDate(day)}
      </button>)}
    </div> : <input type="hidden" name="eventDate" value={dates[0]} />}
    {extraDates.length > 0 && <div className="date-tags">{extraDates.map((day) => <span key={day} className="date-tag">
      {formattedDate(day, true)}
      {creating && <button type="button" aria-label={`Hapus tanggal ${formattedDate(day, true)}`} disabled={pending} onClick={() => toggleDate(day)}><X size={13} /></button>}
    </span>)}</div>}
    {creating && <p className="muted" aria-live="polite">{dates.length ? `${dates.length} tanggal dipilih · ${count} agenda${count === maxAgendaBatch ? " (maksimal)" : ""}` : "Pilih minimal satu tanggal."}</p>}
  </section>;

  return <>
    {calendarOpen && <div className="calendar-screen">
      <div className="page-title"><div><h1>Pilih tanggal agenda</h1><p>{mode === "edit" ? "Edit agenda" : "Buat agenda"}</p></div></div>
      <DatePicker dates={dates} single={!creating} cancel={closeCalendar}
        canAdd={creating ? (day, selected) => countFor([...selected, day]) <= maxAgendaBatch : undefined}
        confirm={(days) => { selectDates(days); setShownDate(days[0]); closeCalendar(); }} />
    </div>}
    <form action={submit} className={`editor-form${templateMode ? " focused-form" : ""}`} hidden={calendarOpen}>
      {creating ? <>
        {dateSection}
        {Object.entries(drafts).sort(([left], [right]) => left.localeCompare(right)).map(([day, entries]) => {
          const selected = dates.includes(day);
          return <section key={day} className="agenda-day form-stack" aria-labelledby={`agenda-day-${day}`} hidden={!selected}>
            <h2 id={`agenda-day-${day}`}>{formattedDate(day, true)}</h2>
            {entries.map((draft, index) => {
              const { id, fields: values, templateId } = draft;
              const prefix = `agenda.${id}.`;
              return <fieldset key={id} className="agenda-draft" disabled={!selected || pending} aria-label={`Agenda ${index + 1}`}>
                <input type="hidden" name="agendaRow" value={id} />
                <input type="hidden" name={prefix + "eventDate"} value={day} />
                <div className="editor-layout">
                  <div className="panel form-stack editor-main">
                    <div className="section-heading"><h3>Agenda {index + 1}</h3>
                      {entries.length > 1 && <button type="button" className="text-link text-danger" disabled={uploads.includes(id)}
                        aria-label={`Hapus agenda ${index + 1} pada ${formattedDate(day, true)}`} onClick={() => removeAgenda(day, id)}>Hapus</button>}
                    </div>
                    <div className="editor-field">
                      <div className="section-heading">
                        <label htmlFor={`agenda-template-${id}`}>Template agenda</label>
                        <Link className="text-link" href={`${directory.base}/template`} target="_blank" rel="noreferrer" aria-label="Kelola template di tab baru">Kelola template</Link>
                      </div>
                      <select id={`agenda-template-${id}`} value={templateId ?? ""}
                        onChange={(event) => changeTemplate(day, draft, templates.find(({ id }) => id === event.target.value))}>
                        <option value="">Isi manual</option>
                        {templates.map((entry) => <option key={entry.id} value={entry.id}>{entry.name ?? entry.title}</option>)}
                      </select>
                    </div>
                    <ActivityFields {...directory} fields={values} prefix={prefix} titleId={`agenda-title-${id}`} onChange={(data) => changeDraft(day, id, data)} />
                  </div>
                  {attachmentOptions && <div className="panel form-stack editor-aside" aria-label={`Lampiran agenda ${index + 1}`}>{attachments(id, prefix)}</div>}
                </div>
              </fieldset>;
            })}
            <div><button id={`add-agenda-${day}`} type="button" className="button" aria-label={`Tambah agenda pada ${formattedDate(day, true)}`}
              disabled={pending || count >= maxAgendaBatch} onClick={() => addAgenda(day)}><Plus size={16} />Tambah agenda</button></div>
          </section>;
        })}
      </> : <div className={templateMode ? undefined : "editor-layout"}>
        <div className="form-stack editor-main">
          <section className="panel form-stack">
            <h2>{templateMode ? "Pengaturan template" : "Informasi kegiatan"}</h2>
            {templateMode && <label>Nama template<input name="templateName" value={name} onChange={(event) => setName(event.target.value)} maxLength={160} required /></label>}
            <ActivityFields {...directory} fields={fields} onChange={setFields} templateMode={templateMode} />
          </section>
          {dateSection}
        </div>
        {attachmentOptions && !templateMode && <aside className="panel form-stack editor-aside" id="lampiran">{attachments(0)}</aside>}
      </div>}
      <div className={`form-actions${creating ? " agenda-submit" : ""}`}>
        {state?.error && <p className="form-error editor-error" role="alert">{state.error}</p>}
        <Link className="button" href={cancelTo}>Batal</Link>
        <button className="button primary" disabled={pending || uploading || (!templateMode && dates.length === 0)}><Check size={16} />{pending ? "Menyimpan…" : templateMode ? "Simpan template" : `Simpan ${creating && count > 1 ? `${count} ` : ""}agenda`}</button></div>
      <ConfirmDialog open={!!templateChange} title={templateChange?.entry ? "Ganti detail dengan template?" : "Kosongkan detail agenda?"}
        message={templateChange?.entry ? "Detail yang sudah diisi pada agenda ini akan diganti dengan isi template." : "Detail yang sudah diisi pada agenda ini akan dikosongkan untuk diisi manual."}
        confirmLabel={templateChange?.entry ? "Ya, ganti" : "Ya, kosongkan"} tone="danger" onCancel={() => setTemplateChange(undefined)}
        onConfirm={() => { if (templateChange) applyTemplate(templateChange.day, templateChange.draft, templateChange.entry); setTemplateChange(undefined); }} />
    </form>
  </>;
}

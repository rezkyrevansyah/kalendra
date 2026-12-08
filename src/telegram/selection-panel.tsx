import Link from "next/link";
import { Eye } from "lucide-react";
import { formattedDate, shiftDate, today, week } from "@/agenda/dates";
import { maxSpanDays, type PublicationSelection } from "./selection";

type Day = { date: string; count: number };

/**
 * Panel pilihan tanggal untuk halaman kirim ke Telegram. Form memakai GET sehingga pilihan tersimpan di URL
 * dan pratinjau di server selalu sama dengan yang akan dikirim.
 */
export function SelectionPanel({ path, selection, days, chosen, group }: {
  path: string; selection: PublicationSelection; days: Day[]; chosen: Set<string>; group?: string;
}) {
  const { mode, start, end } = selection;
  const link = (values: Record<string, string>) => `${path}?${new URLSearchParams({ ...(group ? { grup: group } : {}), ...values })}`;
  const thisWeek = week(today());
  const nextWeek = week(shiftDate(thisWeek.start, 7));
  const presets = [
    { label: "Hari ini", start: today(), end: today() },
    { label: "Minggu ini", ...thisWeek },
    { label: "Minggu depan", ...nextWeek },
  ];
  return <section className="panel detail-panel selection-panel" aria-labelledby="judul-pilihan">
    <div className="section-heading"><h2 id="judul-pilihan">Pilih agenda yang dikirim</h2></div>
    <nav className="segmented" aria-label="Cara memilih tanggal">
      {([["rentang", "Rentang tanggal"], ["satuan", "Pilih tanggal satuan"]] as const).map(([value, label]) =>
        <Link key={value} href={link({ mode: value, mulai: start, sampai: end })} aria-current={mode === value ? "true" : undefined}>{label}</Link>)}
    </nav>
    <form className="form-stack" action={path}>
      <input type="hidden" name="mode" value={mode} />
      {group && <input type="hidden" name="grup" value={group} />}
      <div className="date-range">
        <label>Dari tanggal<input type="date" name="mulai" defaultValue={start} required /></label>
        <label>Sampai tanggal<input type="date" name="sampai" defaultValue={end} min={start} required /></label>
      </div>
      <div className="preset-links" aria-label="Pilihan cepat">
        {presets.map((preset) => <Link key={preset.label} className="text-link" href={link({ mode, mulai: preset.start, sampai: preset.end })}>{preset.label}</Link>)}
      </div>
      {mode === "satuan" && <fieldset className="day-options">
        <legend>Tanggal dengan agenda</legend>
        <input type="hidden" name="saring" value="1" />
        {days.length ? days.map(({ date, count }) => <label className="check-line" key={date}>
          <input type="checkbox" name="tanggal" value={date} defaultChecked={chosen.has(date)} />
          <span>{formattedDate(date)} <small>· {count} agenda</small></span>
        </label>) : <p className="muted">Tidak ada agenda pada rentang ini. Ubah tanggal di atas lalu tampilkan lagi.</p>}
      </fieldset>}
      <p className="muted">{mode === "rentang"
        ? `Semua agenda dari tanggal mulai sampai tanggal akhir ikut dikirim. Maksimal ${maxSpanDays} hari.`
        : "Atur rentang untuk melihat tanggal yang punya agenda, lalu centang tanggal yang dikirim."}</p>
      <div><button className="button"><Eye size={16} />Tampilkan pratinjau</button></div>
    </form>
  </section>;
}

const weekday = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const concise = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", day: "numeric", month: "short" });
const withYear = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const shortWeekday = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const complete = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });
const monthName = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });
const longMonth = new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", month: "long" });

export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function isoDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(+date) && date.toISOString().slice(0, 10) === value;
}

export function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function week(value: string) {
  const current = isoDate(value) ? value : today();
  const weekdayIndex = new Date(`${current}T00:00:00Z`).getUTCDay();
  const start = shiftDate(current, -((weekdayIndex + 6) % 7));
  return { start, end: shiftDate(start, 6) };
}

export function formattedDate(value: string, includeYear = false) {
  return (includeYear ? complete : weekday).format(new Date(`${value}T00:00:00Z`));
}

export function formattedShortDate(value: string) {
  return shortWeekday.format(new Date(`${value}T00:00:00Z`));
}

export function formattedWeek(start: string, end: string) {
  const left = start.slice(0, 7) === end.slice(0, 7) ? start.slice(8).replace(/^0/, "") : concise.format(new Date(`${start}T00:00:00Z`));
  return `${left}–${withYear.format(new Date(`${end}T00:00:00Z`))}`;
}

/** Rentang tanggal dengan nama bulan penuh, misalnya "7–13 Desember 2026" atau "28 Desember 2026–3 Januari 2027". */
export function formattedLongRange(start: string, end: string) {
  const part = (value: string) => ({ year: value.slice(0, 4), month: longMonth.format(new Date(`${value}T00:00:00Z`)), day: String(Number(value.slice(8))) });
  const [from, to] = [part(start), part(end)];
  if (start === end) return `${to.day} ${to.month} ${to.year}`;
  if (from.year !== to.year) return `${from.day} ${from.month} ${from.year}–${to.day} ${to.month} ${to.year}`;
  if (from.month !== to.month) return `${from.day} ${from.month}–${to.day} ${to.month} ${to.year}`;
  return `${from.day}–${to.day} ${to.month} ${to.year}`;
}

export function formattedTime(start: string | null, end: string | null, includeZone = true) {
  if (!start) return "Seharian";
  const time = (value: string) => value.slice(0, 5).replace(":", ".");
  return `${time(start)}–${end ? time(end) : "Selesai"}${includeZone ? " WIB" : ""}`;
}

export function calendarMonth(value: string) {
  const first = new Date(`${value}-01T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7;
  const shiftMonth = (step: number) => {
    const date = new Date(+first);
    date.setUTCMonth(date.getUTCMonth() + step);
    if (date.getUTCFullYear() < 1000 || date.getUTCFullYear() > 9999) return value;
    return date.toISOString().slice(0, 7);
  };
  const next = shiftMonth(1);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((offset + count) / 7) * 7;
  const days = Array.from({ length: cells }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= count ? `${value}-${String(day).padStart(2, "0")}` : null;
  });
  return { caption: monthName.format(first), days, previous: shiftMonth(-1), next };
}

export function duration(start: string | null, end: string | null) {
  if (!start || !end) return "—";
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
  return `${minutes(end) - minutes(start)} menit`;
}

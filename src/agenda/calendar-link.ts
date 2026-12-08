import { isoDate, shiftDate } from "./dates.ts";

export function calendarLink(event: {
  title: string; date: string; start: string; end: string; allDay: boolean; location?: string; agendaUrl?: string;
}) {
  if (!isoDate(event.date)) return;
  const date = event.date.replaceAll("-", "");
  let dates = `${date}/${shiftDate(event.date, 1).replaceAll("-", "")}`;
  if (!event.allDay) {
    const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!clock.test(event.start) || !clock.test(event.end) || event.start >= event.end) return;
    const utc = (time: string) => new Date(`${event.date}T${time}:00+07:00`).toISOString().replace(/[-:]|\.\d{3}/g, "");
    dates = `${utc(event.start)}/${utc(event.end)}`;
  }
  const url = new URL("https://calendar.google.com/calendar/render");
  url.search = new URLSearchParams({ action: "TEMPLATE", text: event.title, dates, ctz: "Asia/Jakarta", location: event.location ?? "" }).toString();
  if (event.agendaUrl) url.searchParams.set("details", "Buka agenda di Kalendra\n" + event.agendaUrl);
  return url.href;
}

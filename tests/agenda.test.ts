import assert from "node:assert/strict";
import test from "node:test";
import { calendarMonth, formattedTime, isoDate, week } from "../src/agenda/dates.ts";
import { mapsLink, readActivity, readAgendaBatch, readDates } from "../src/agenda/validation.ts";

test("minggu WIB dimulai pada Senin dan menangani lintas tahun", () => {
  assert.deepEqual(week("2027-01-01"), { start: "2026-12-28", end: "2027-01-03" });
  assert.equal(isoDate("2026-02-29"), false);
  assert.equal(isoDate("2028-02-29"), true);
  assert.equal(formattedTime("07:30:00", null), "07.30–Selesai WIB");
});

test("tanggal berulang dibuat unik dan perubahan hanya menerima satu tanggal", () => {
  const dates = new FormData();
  ["2026-12-09", "2026-12-07", "2026-12-09"].forEach((date) => dates.append("eventDate", date));
  assert.deepEqual(readDates(dates, false).data, ["2026-12-07", "2026-12-09"]);
  assert.equal(readDates(dates, true).success, false);
});

test("kalender pemilihan tanggal mengikuti urutan Senin dan batas bulan", () => {
  const month = calendarMonth("2028-02");
  assert.equal(month.days[0], null);
  assert.equal(month.days[1], "2028-02-01");
  assert.equal(month.days.filter(Boolean).at(-1), "2028-02-29");
  assert.equal(calendarMonth("2026-12").next, "2027-01");
});

test("agenda pada tanggal yang sama menyimpan detail dan lampiran masing-masing", () => {
  const form = new FormData();
  for (const [id, day, title] of [["0", "2026-12-07", "Sprint Planning"], ["2", "2026-12-07", "Review"], ["1", "2026-12-08", "Daily Scrum"]]) {
    form.append("agendaRow", id);
    form.set(`agenda.${id}.eventDate`, day);
    form.set(`agenda.${id}.title`, title);
    form.set(`agenda.${id}.kind`, "daring");
    form.set(`agenda.${id}.meetingUrl`, `https://example.com/meet/${id}`);
  }
  form.append("agenda.2.attachmentFileId", "review-file");
  form.append("agenda.1.attachmentFileId", "scrum-file");
  const result = readAgendaBatch(form);
  assert.deepEqual(result.entries?.map(({ activity, eventDate, files }) => [eventDate, activity.title, activity.meetingUrl, files]), [
    ["2026-12-07", "Sprint Planning", "https://example.com/meet/0", []],
    ["2026-12-07", "Review", "https://example.com/meet/2", ["review-file"]],
    ["2026-12-08", "Daily Scrum", "https://example.com/meet/1", ["scrum-file"]],
  ]);
  form.set("agenda.2.title", "");
  assert.match(readAgendaBatch(form).error ?? "", /Agenda 2.*Judul agenda wajib diisi/);
  form.append("agendaRow", "0");
  assert.equal(readAgendaBatch(form).entries, undefined);
});

test("server menolak urutan waktu salah, URL berbahaya, dan agenda luring tanpa lokasi", () => {
  const form = new FormData();
  form.set("title", "Daily Scrum");
  form.set("kind", "daring");
  form.set("meetingUrl", "https://meet.google.com/abc-defg-hij");
  form.set("startTime", "08:30");
  assert.equal(readActivity(form).success, true);
  form.set("endTime", "08:00");
  assert.equal(readActivity(form).success, false);
  form.set("endTime", "09:00");
  form.set("meetingUrl", "javascript:alert(1)");
  assert.equal(readActivity(form).success, false);
  form.set("kind", "luring");
  assert.equal(readActivity(form).success, false);
  form.set("locationId", "018f0391-f6ca-78ae-8961-0f6489fa513d");
  const result = readActivity(form);
  assert.equal(result.success, true);
  assert.equal(result.data?.meetingUrl, null);
  assert.equal(new URL(mapsLink("Ruang Al-Falah", "Jakarta", null)).searchParams.get("query"), "Ruang Al-Falah, Jakarta");
});

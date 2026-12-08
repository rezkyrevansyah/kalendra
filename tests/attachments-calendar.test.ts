import assert from "node:assert/strict";
import test from "node:test";
import { attachmentDescription, attachmentFormat } from "../src/agenda/attachment-info.ts";
import { calendarLink } from "../src/agenda/calendar-link.ts";

test("nama lampiran menentukan tipe yang disajikan dan label ukuran", () => {
  assert.deepEqual(attachmentFormat("Bahan.DOCX"), ["DOCX", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
  assert.equal(attachmentFormat("surat.pdf.html"), undefined);
  assert.equal(attachmentFormat("pdf"), undefined);
  assert.equal(attachmentDescription("Bahan.pdf", 240 * 1024), "PDF · 240 KB");
});

test("Calendar memakai WIB, memvalidasi jam, dan mengakhiri acara sehari penuh pada hari berikutnya", () => {
  const event = { title: "Koordinasi & IT", date: "2026-12-31", start: "05:30", end: "06:00", allDay: false, agendaUrl: "https://kalendra.example/unit/ddit/agenda/uji" };
  const url = new URL(calendarLink(event)!);
  assert.equal(url.searchParams.get("text"), event.title);
  assert.equal(url.searchParams.get("dates"), "20261230T223000Z/20261230T230000Z");
  assert.equal(url.searchParams.get("details"), "Buka agenda di Kalendra\n" + event.agendaUrl);
  assert.equal(new URL(calendarLink({ ...event, allDay: true })!).searchParams.get("dates"), "20261231/20270101");
  assert.equal(calendarLink({ ...event, end: "05:00" }), undefined);
});

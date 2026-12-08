import assert from "node:assert/strict";
import test from "node:test";
import { formattedLongRange } from "../src/agenda/dates.ts";
import { agendaMessage, clockEmoji, telegramLength, type MessageItem } from "../src/telegram/message.ts";

const item = (values: Partial<MessageItem>): MessageItem => ({
  id: "1", title: "Daily Scrum Uji 294238", date: "2026-12-07", status: "terjadwal", startTime: "08:30:00", endTime: "09:00:00",
  location: { kind: "place", text: "Ruang Al-Falah Uji 294238" }, href: "https://kalendra.test/unit/ddit/agenda/1", attachments: [], ...values,
});

test("rentang tanggal memakai nama bulan penuh", () => {
  assert.equal(formattedLongRange("2026-12-07", "2026-12-13"), "7–13 Desember 2026");
  assert.equal(formattedLongRange("2026-11-30", "2026-12-06"), "30 November–6 Desember 2026");
  assert.equal(formattedLongRange("2026-12-28", "2027-01-03"), "28 Desember 2026–3 Januari 2027");
  assert.equal(formattedLongRange("2026-12-10", "2026-12-10"), "10 Desember 2026");
});

test("emoji jam mengikuti jam mulai dan agenda seharian memakai kalender", () => {
  assert.equal(clockEmoji("10:00:00"), "🕙");
  assert.equal(clockEmoji("08:30:00"), "🕣");
  assert.equal(clockEmoji("12:05:00"), "🕛");
  assert.equal(clockEmoji("23:50:00"), "🕛");
  assert.equal(clockEmoji(null), "🗓");
});

test("pesan agenda mengikuti format: header, hari kapital, blok agenda, dan tautan lihat detail", () => {
  const message = agendaMessage({ unitName: "Direktorat Digitalisasi & IT", start: "2026-12-07", end: "2026-12-13", items: [
    item({}),
    item({ id: "2", title: "Uji Google Calendar", date: "2026-12-09", startTime: "10:00:00", endTime: "10:30:00", location: { kind: "online", text: "Rapat daring" } }),
    item({ id: "3", date: "2026-12-10", status: "batal", attachments: [{ name: "Notulen <A>.pdf", href: "https://kalendra.test/lampiran/abc" }] }),
  ] });
  const lines = message.split("\n");
  assert.equal(lines[0], "📅 <b>AGENDA DIREKTORAT DIGITALISASI &amp; IT</b>");
  assert.equal(lines[1], "<i>7–13 Desember 2026</i>");
  assert.ok(message.includes("<b>SENIN, 7 DESEMBER</b>"));
  assert.ok(message.includes("<b>RABU, 9 DESEMBER</b>"));
  assert.ok(message.includes("<b>KAMIS, 10 DESEMBER</b>"));
  assert.ok(message.includes("🕣 <b>08.30–09.00 WIB</b>\n<b>Daily Scrum Uji 294238</b>\n📍 Ruang Al-Falah Uji 294238\n🟢 Terjadwal\n\n↗ <a href=\"https://kalendra.test/unit/ddit/agenda/1\">Lihat detail agenda</a>"));
  assert.ok(message.includes("🕙 <b>10.00–10.30 WIB</b>\n<b>Uji Google Calendar</b>\n💻 Rapat daring"));
  assert.ok(message.includes("🔴 <b>DIBATALKAN</b>"));
  assert.ok(message.includes('📎 <a href="https://kalendra.test/lampiran/abc">Notulen &lt;A&gt;.pdf</a>'), "nama berkas di-escape");
});

test("teks dinamis di-escape dan pesan kosong tetap bermakna", () => {
  const message = agendaMessage({ unitName: "X", start: "2026-12-07", end: "2026-12-07", items: [item({ title: '<script>"x"</script>' })] });
  assert.ok(!message.includes("<script>"));
  assert.ok(message.includes("&lt;script&gt;&quot;x&quot;&lt;/script&gt;"));
  assert.ok(agendaMessage({ unitName: "X", start: "2026-12-07", end: "2026-12-07", items: [] }).endsWith("Tidak ada agenda pada pilihan ini."));
});

test("panjang pesan Telegram tidak menghitung tag dan menghitung entitas satu karakter", () => {
  assert.equal(telegramLength("<b>ab</b> &amp; <a href=\"https://x.test\">c</a>"), 6);
});

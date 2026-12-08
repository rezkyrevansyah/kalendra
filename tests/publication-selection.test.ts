import assert from "node:assert/strict";
import test from "node:test";
import { effectiveSelection, parseSelection, selectionQuery } from "../src/telegram/selection.ts";
import { pageItems } from "../src/ui/page-items.ts";

test("rentang tanggal dibaca apa adanya dan tanggal satuan diabaikan", () => {
  assert.deepEqual(parseSelection({ mode: "rentang", mulai: "2026-12-07", sampai: "2026-12-13", tanggal: ["2026-12-08"] }),
    { mode: "rentang", start: "2026-12-07", end: "2026-12-13", dates: [] });
});

test("rentang tidak valid dikoreksi dan dibatasi 62 hari", () => {
  assert.equal(parseSelection({ mulai: "2026-12-10", sampai: "2026-12-01" }).end, "2026-12-10");
  assert.equal(parseSelection({ mulai: "2026-01-01", sampai: "2026-12-31" }).end, "2026-03-03");
  assert.equal(parseSelection({ mulai: "bukan-tanggal" }).mode, "rentang");
});

test("mode satuan menyaring tanggal di luar rentang, menghapus duplikat, dan mengurutkan", () => {
  const selection = parseSelection({ mode: "satuan", mulai: "2026-12-07", sampai: "2026-12-13", tanggal: ["2026-12-10", "2026-12-08", "2026-12-10", "2027-01-01", "x"] });
  assert.deepEqual(selection.dates, ["2026-12-08", "2026-12-10"]);
  assert.deepEqual(effectiveSelection(selection), { start: "2026-12-08", end: "2026-12-10", dates: ["2026-12-08", "2026-12-10"] });
});

test("pilihan disimpan dan dibuka kembali dengan identitas yang sama", () => {
  for (const original of [{ start: "2026-12-07", end: "2026-12-13", dates: [] }, { start: "2026-12-08", end: "2026-12-10", dates: ["2026-12-08", "2026-12-10"] }]) {
    const query = selectionQuery(original);
    const again = parseSelection({ mode: query.get("mode"), mulai: query.get("mulai"), sampai: query.get("sampai"), tanggal: query.getAll("tanggal") });
    assert.deepEqual(effectiveSelection(again), original);
  }
});

test("nomor halaman menampilkan tetangga dan celah", () => {
  assert.deepEqual(pageItems(1, 1), [1]);
  assert.deepEqual(pageItems(2, 3), [1, 2, 3]);
  assert.deepEqual(pageItems(1, 10), [1, 2, "gap", 10]);
  assert.deepEqual(pageItems(5, 10), [1, "gap", 4, 5, 6, "gap", 10]);
  assert.deepEqual(pageItems(10, 10), [1, "gap", 9, 10]);
});

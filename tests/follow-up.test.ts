import assert from "node:assert/strict";
import test from "node:test";
import { canUpdateTask, isOverdue } from "../src/follow-up/status.ts";

test("hanya admin dan PIC tugas bisa memperbarui progres", () => {
  assert.equal(canUpdateTask("admin", "admin-unit", "pic-a"), true);
  assert.equal(canUpdateTask("anggota", "pic-a", "pic-a"), true);
  assert.equal(canUpdateTask("pic", "pic-b", "pic-a"), false);
  assert.equal(canUpdateTask("notulis", "notulis", "pic-a"), false);
});

test("rekap hanya menghitung tugas belum selesai dengan tenggat sebelum hari ini", () => {
  assert.equal(isOverdue("2026-12-06", "kendala", "2026-12-07"), true);
  assert.equal(isOverdue("2026-12-06", "selesai", "2026-12-07"), false);
  assert.equal(isOverdue("2026-12-07", "dikerjakan", "2026-12-07"), false);
});

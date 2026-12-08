import assert from "node:assert/strict";
import { test } from "node:test";
import { declarations, parseCommand, readIntent } from "../src/telegram/chat-intent.ts";

test("perintah Telegram memakai parser yang sama dengan intent Gemini", () => {
  assert.deepEqual(parseCommand("/agenda@kalendra_ddit_test_bot minggu ini"), readIntent("agenda", { period: "minggu-ini" }));
  assert.deepEqual(parseCommand("/jira kuj-1"), readIntent("jira", { key: "KUJ-1" }));
  assert.deepEqual(parseCommand("/start"), { name: "start" });
  assert.deepEqual(parseCommand("/batal"), { name: "batal" });
  assert.deepEqual(parseCommand("/jira"), { name: "jira-help" });
  assert.equal(parseCommand("/tidak-ada"), undefined);
});

test("intent dari Gemini menolak aksi, parameter akses, dan nilai di luar kontrak", () => {
  assert.equal(readIntent("updateJira", { key: "KUJ-1" }), undefined);
  assert.equal(readIntent("status", { task: "Contoh", to: "selesai", actor: "admin" }), undefined);
  assert.equal(readIntent("status", { to: "dihapus" }), undefined);
  assert.equal(readIntent("agenda", { period: "kemarin" }), undefined);
  assert.equal(readIntent("jira", { key: "KUJ-1/../../" }), undefined);
  assert.deepEqual(readIntent("backlog", { high: true, unassigned: true }), {
    name: "backlog", filter: { high: true, unassigned: true, bugs: false },
  });
  assert.equal(declarations.find(({ name }) => name === "status")?.parametersJsonSchema.type, "object");
});

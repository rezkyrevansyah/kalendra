import assert from "node:assert/strict";
import test from "node:test";
import { returnPath } from "../src/auth/return-path.ts";

test("login returns only to a route within the Kalendra workspace", () => {
  assert.equal(returnPath("/unit/ddit/agenda?minggu=2031-04-14"), "/unit/ddit/agenda?minggu=2031-04-14");
  for (const value of ["//example.com", "https://example.com", "/unit/%2e%2e/masuk", "/unit/\\example.com", ["/unit/ddit"]]) {
    assert.equal(returnPath(value), undefined);
  }
});

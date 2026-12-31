import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("./worker.js", import.meta.url), "utf8");
const workerUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const { shouldCreateAutoFix } = await import(workerUrl);

const now = Date.parse("2026-12-31T12:00:00.000Z");
const repeatedErrors = [
  { mensaje: "Timeout de red", fecha: "2026-12-30T12:00:00.000Z" },
  { mensaje: " timeout   de red ", fecha: "2026-12-30T13:00:00.000Z" },
  { mensaje: "Timeout de red", fecha: "2026-12-30T14:00:00.000Z" },
];

test("does not create an auto-fix before the same error reaches three occurrences", () => {
  assert.equal(shouldCreateAutoFix("Timeout de red", repeatedErrors.slice(0, 2), [], now), false);
});

test("creates an auto-fix at three matching occurrences", () => {
  assert.equal(shouldCreateAutoFix("Timeout de red", repeatedErrors, [], now), true);
});

test("does not propose the same error twice", () => {
  assert.equal(shouldCreateAutoFix("Timeout de red", repeatedErrors, ["timeout de red"], now), false);
});

test("ignores matching errors older than the 30-day window", () => {
  const oldErrors = repeatedErrors.map((entry) => ({
    ...entry,
    fecha: "2026-11-01T10:00:00.000Z",
  }));
  assert.equal(shouldCreateAutoFix("Timeout de red", oldErrors, [], now), false);
});

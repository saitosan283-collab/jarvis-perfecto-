import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { handleRequest } from "./agents/jefe/orquestador.js";
import { createQuote, summarizeSales } from "./agents/ventas/ventas.js";
import { findRepeatedErrors } from "./agents/auto-mejora/auto-mejora.js";
import { reviewAction } from "./agents/guardian/guardian.js";

const agentFiles = [
  "jefe/orquestador.js",
  "memoria/memoria.js",
  "calendario/calendario.js",
  "ventas/ventas.js",
  "codigo/codigo.js",
  "voz/voz.js",
  "manos/manos.js",
  "conocimiento/conocimiento.js",
  "guardian/guardian.js",
  "auto-mejora/auto-mejora.js",
];

test("the ten requested agent modules exist", async () => {
  await Promise.all(agentFiles.map((file) => access(new URL(`./agents/${file}`, import.meta.url))));
});

test("the preserved screens and all five personal-progress areas exist", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const screen of ["calendario", "panel", "progreso"]) assert.match(html, new RegExp(`id="${screen}"`));
  for (const area of ["Calendario personal", "Mi Día", "Mi Tiempo", "Mi Cuerpo", "Mi Vida"]) assert.ok(html.includes(area));
  assert.match(html, /data-go="progreso"/);
});

test("the chief addresses the user as Señor and routes tomorrow to calendar and memory", async () => {
  const result = await handleRequest("¿Qué tengo mañana?");
  assert.equal(result.speaker, "JARVIS");
  assert.match(result.response, /^Señor,/);
  assert.deepEqual(result.agents, ["calendario", "memoria"]);
});

test("the guardian blocks credentials and direct changes to main", () => {
  assert.equal(reviewAction({ type: "reveal_credentials" }).status, "blocked");
  assert.equal(reviewAction({ type: "push_main", approved: true }).status, "blocked");
  assert.equal(reviewAction({ type: "write_files" }).status, "approval_required");
  assert.equal(reviewAction({ type: "write_files", approved: true }).status, "approved");
  assert.equal(reviewAction({ type: "unrecognized_external_action", approved: true }).status, "approval_required");
});

test("sales summaries ignore invalid amounts and do not invent a goal", () => {
  assert.deepEqual(summarizeSales([{ amount: 25 }, { amount: -4 }, { amount: "12" }]), {
    total: 25,
    goal: null,
    remaining: null,
    count: 1,
  });
});

test("quotes are drafts and calculate totals without sending anything", () => {
  assert.deepEqual(createQuote([{ name: "Servicio", quantity: 2, unitPrice: 12.5 }]), {
    lines: [{ name: "Servicio", quantity: 2, unitPrice: 12.5, total: 25 }],
    total: 25,
    status: "draft",
  });
  assert.throws(() => createQuote([{ name: "Servicio", quantity: -1, unitPrice: 10 }]), /cantidad positiva/);
});

test("auto-improvement proposes only errors repeated at least three times", () => {
  assert.deepEqual(
    findRepeatedErrors([{ message: "Timeout" }, { message: " timeout " }, { message: "TIMEOUT" }, { message: "Other" }]),
    [{ message: "timeout", count: 3 }],
  );
});

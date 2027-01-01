import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("./worker.js", import.meta.url), "utf8");
const catalog = JSON.parse(await readFile(new URL("./apis.json", import.meta.url), "utf8"));
const catalogImport = 'import API_CATALOG from "./apis.json";';
if (!source.includes(catalogImport)) throw new Error("No se encontró la importación de apis.json en worker.js.");
const executableSource = source.replace(catalogImport, `const API_CATALOG = ${JSON.stringify(catalog)};`);
const workerUrl = `data:text/javascript;base64,${Buffer.from(executableSource).toString("base64")}`;
const { shouldCreateAutoFix, agenteBuscador, runPublicApiAgents } = await import(workerUrl);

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

test("the Buscador selects free catalog APIs for weather and Bitcoin", () => {
  assert.equal(agenteBuscador("clima en Matagalpa").api.name, "Open-Meteo");
  assert.equal(agenteBuscador("precio del bitcoin").api.name, "CoinGecko");
});

test("the Executor and Respuesta report live weather returned by Open-Meteo", async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    requestedUrls.push(url);
    if (url.hostname === "geocoding-api.open-meteo.com") {
      return Response.json({ results: [{ name: "Matagalpa", admin1: "Matagalpa", latitude: 12.93, longitude: -85.92 }] });
    }
    return Response.json({ current: { temperature_2m: 27.4, apparent_temperature: 29.1, wind_speed_10m: 8.2, weather_code: 2 } });
  };
  try {
    const result = await runPublicApiAgents("clima en Matagalpa");
    assert.match(result.reply, /Matagalpa/);
    assert.match(result.reply, /27\.4 °C/);
    assert.match(result.reply, /Open-Meteo/);
    assert.equal(requestedUrls.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("the Executor and Respuesta report the live Bitcoin price from CoinGecko", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ bitcoin: { usd: 65432.1, usd_24h_change: 2.5 } });
  try {
    const result = await runPublicApiAgents("precio del bitcoin");
    assert.match(result.reply, /65,432\.10/);
    assert.match(result.reply, /2\.50%/);
    assert.match(result.reply, /CoinGecko/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("news results contain real headlines and links from the RSS response", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(
    "<rss><channel><item><title>Noticia real &amp; reciente</title><link>https://news.example/story</link><pubDate>Thu, 01 Jan 2027 00:00:00 GMT</pubDate></item></channel></rss>",
    { headers: { "Content-Type": "application/rss+xml" } }
  );
  try {
    const result = await runPublicApiAgents("noticias de hoy");
    assert.match(result.reply, /Noticia real & reciente/);
    assert.match(result.reply, /https:\/\/news\.example\/story/);
    assert.match(result.reply, /Google News RSS/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sports results report only a score returned by the scoreboard", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    events: [{
      name: "Real Madrid vs Barcelona",
      date: new Date().toISOString(),
      status: { type: { completed: true, shortDetail: "Final" } },
      competitions: [{ competitors: [
        { homeAway: "home", score: "2", team: { displayName: "Real Madrid" } },
        { homeAway: "away", score: "1", team: { displayName: "Barcelona" } },
      ] }],
    }],
  });
  try {
    const result = await runPublicApiAgents("resultado del Real Madrid");
    assert.match(result.reply, /Real Madrid 2 - 1 Barcelona/);
    assert.match(result.reply, /ESPN Soccer Scoreboard/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("unavailable catalog connectors return an explicit limitation, not invented data", async () => {
  const result = await runPublicApiAgents("precio del euro");
  assert.equal(result.status, "no_api");
  assert.match(result.reply, /No tengo un conector verificado/);
  assert.match(result.reply, /apis\.json/);
});

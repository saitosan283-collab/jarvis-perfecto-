import { appendAgentLog, readMemory } from "../../runtime.js";
import { run as runMemoria } from "../memoria/memoria.js";
import { run as runCalendario } from "../calendario/calendario.js";
import { run as runVentas } from "../ventas/ventas.js";
import { run as runCodigo } from "../codigo/codigo.js";
import { run as runVoz } from "../voz/voz.js";
import { run as runManos } from "../manos/manos.js";
import { run as runConocimiento } from "../conocimiento/conocimiento.js";
import { run as runGuardian } from "../guardian/guardian.js";
import { run as runAutoMejora } from "../auto-mejora/auto-mejora.js";

const routes = [
  { pattern: /\b(qué|que) tengo mañana\b|\bmañana\b/i, agents: [["calendario", runCalendario], ["memoria", runMemoria]] },
  { pattern: /\b(recuérdame|recordatorio|agenda|calendario)\b/i, agents: [["calendario", runCalendario]] },
  { pattern: /\b(vende|venta|ventas|presupuesto|farmacia|cliente)\b/i, agents: [["ventas", runVentas]] },
  { pattern: /\b(tienda|código|codigo|bug|programa|web)\b/i, agents: [["codigo", runCodigo]] },
  { pattern: /\b(voz|habla|manejo|conducir)\b/i, agents: [["voz", runVoz]] },
  { pattern: /\b(crea archivo|crear archivo|busca en web|abre app|automatiza)\b/i, agents: [["manos", runManos]] },
  { pattern: /\b(enséñame|ensename|aprende|idea|conocimiento)\b/i, agents: [["conocimiento", runConocimiento]] },
  { pattern: /\b(seguridad|riesgo|aprobar|aprobación|aprobacion)\b/i, agents: [["guardian", runGuardian]] },
  { pattern: /\b(auto.?mejora|error repetido|revisión diaria|revision diaria)\b/i, agents: [["auto-mejora", runAutoMejora]] },
  { pattern: /\b(recuerda que|guarda en memoria|memoriza)\b/i, agents: [["memoria", runMemoria]] },
];

export async function handleRequest(message, options = {}) {
  const request = String(message ?? "").trim();
  await readMemory(import.meta.url);
  if (!request) {
    await appendAgentLog(import.meta.url, "Pedido vacío; no se ejecutó ningún agente.");
    return { speaker: "JARVIS", response: "Señor, dígame qué necesita y lo dirigiré al agente adecuado.", agents: [] };
  }

  const route = routes.find(({ pattern }) => pattern.test(request));
  const selected = route?.agents ?? [["jefe", async () => ({ reply: "Puedo ayudarle con agenda, ventas, código, voz, tareas locales, conocimiento y seguridad." })]];
  const results = [];
  for (const [name, agent] of selected) {
    results.push({ agent: name, result: await agent(request, options) });
  }
  const summary = results.map(({ result }) => result.reply).filter(Boolean).join(" ");
  await appendAgentLog(import.meta.url, `Pedido atendido por ${selected.map(([name]) => name).join(" y ")}.`);
  return { speaker: "JARVIS", response: `Señor, ${summary}`, agents: selected.map(([name]) => name), results };
}

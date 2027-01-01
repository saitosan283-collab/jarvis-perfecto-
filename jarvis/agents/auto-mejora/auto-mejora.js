import { appendFile } from "node:fs/promises";
import { appendAgentLog, readMemory } from "../../runtime.js";

export function findRepeatedErrors(errors = [], threshold = 3) {
  const counts = new Map();
  for (const error of errors) {
    const key = String(error?.message ?? "").trim().toLocaleLowerCase("es");
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= threshold)
    .map(([message, count]) => ({ message, count }));
}

export async function run(input, options = {}) {
  await readMemory(import.meta.url);
  const repeated = findRepeatedErrors(options.errors);
  await appendAgentLog(import.meta.url, `Revisión local completada; ${repeated.length} patrón(es) repetido(s).`);
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const report = `\n## ${new Date().toISOString()}\n\n- Patrones repetidos revisados: ${repeated.length}.\n- ${repeated.length ? "Se preparó una propuesta para revisión humana." : "No se detectaron patrones con tres o más repeticiones."}\n`;
  await appendFile(new URL("../../MEJORAS.md", import.meta.url), report, "utf8");
  if (!repeated.length) return { reply: "No hay errores repetidos tres veces en los datos revisados.", repeated, status: "no_pattern" };
  const proposals = repeated.map((error) => ({ ...error, branch: `auto-fix-${date}`, pullRequestRequired: true, mergeAutomatically: false }));
  return { reply: "Detecté errores repetidos. Preparé propuestas para una rama y Pull Request; requieren aprobación y nunca se fusionan automáticamente.", proposals, status: "proposal" };
}

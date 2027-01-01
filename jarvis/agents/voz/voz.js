import { appendAgentLog, readMemory } from "../../runtime.js";

export async function run(input) {
  await readMemory(import.meta.url);
  const request = String(input ?? "").trim();
  await appendAgentLog(import.meta.url, "Se preparó una respuesta de voz; la reproducción requiere una acción del usuario.");
  return {
    reply: `A la orden, Señor. ${request ? `Entendido: ${request}. ` : ""}La voz del navegador puede leer el texto cuando usted la active; con calma, que hasta el tráfico merece su propio informe.`,
    status: "speech_ready",
  };
}

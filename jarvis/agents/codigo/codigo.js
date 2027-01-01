import { appendAgentLog, readMemory } from "../../runtime.js";

export async function run(input) {
  await readMemory(import.meta.url);
  await appendAgentLog(import.meta.url, "Se preparó una guía de código sin editar archivos del proyecto.");
  return {
    reply: "Puedo desglosar la tienda o el bug en cambios pequeños y explicar cada parte en español. No modificaré funciones existentes sin aprobación.",
    status: "plan_only",
    request: String(input ?? "").trim(),
  };
}

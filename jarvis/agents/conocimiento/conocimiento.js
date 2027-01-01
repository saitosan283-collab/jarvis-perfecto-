import { appendAgentLog, readMemory } from "../../runtime.js";

const lesson = {
  topic: "Revisión de avances",
  text: "Una meta semanal funciona mejor cuando se divide en pasos medibles para hoy; así puede distinguir progreso real de una impresión.",
  minutes: 2,
};

export async function run() {
  await readMemory(import.meta.url);
  await appendAgentLog(import.meta.url, "Se compartió una lección breve; no se guardó información personal.");
  return { reply: `${lesson.topic}: ${lesson.text}`, lesson };
}

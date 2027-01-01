import { appendAgentLog, readMemory } from "../../runtime.js";

const routine = [
  { time: "06:00", task: "Despertar y revisar el plan del día." },
  { time: "09:00", task: "Preparar el seguimiento de cinco clientes; los mensajes quedan como borrador." },
  { time: "12:00", task: "Revisar el resumen de medio día." },
  { time: "18:00", task: "Cerrar el día y revisar la distribución propuesta: 40% invertir, 30% vivir, 30% anuncios." },
  { time: "21:00", task: "Anotar tres cosas buenas del día." },
];

export async function run(input) {
  await readMemory(import.meta.url);
  await appendAgentLog(import.meta.url, "Se consultó la rutina diaria; no se programaron notificaciones externas.");
  return {
    reply: `Su rutina sugerida: ${routine.map(({ time, task }) => `${time} ${task}`).join(" ")}`,
    schedule: routine,
    status: "local_plan",
  };
}

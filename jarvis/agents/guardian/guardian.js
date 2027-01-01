import { appendAgentLog, readMemory } from "../../runtime.js";

const approvalTypes = new Set([
  "delete_files",
  "send_whatsapp",
  "spend_money",
  "persist_memory",
  "write_files",
  "remove_working_features",
  "external_automation",
  "create_pr",
]);
const safeTypes = new Set([
  "read_memory",
  "read_calendar",
  "summarize_sales",
  "draft_quote",
  "prepare_plan",
]);

export function reviewAction(action = {}) {
  if (action.type === "reveal_credentials" || action.type === "search_credentials") {
    return { approved: false, status: "blocked", reason: "Las credenciales no se buscan ni se muestran." };
  }
  if (action.type === "push_main" || action.type === "merge_main") {
    return { approved: false, status: "blocked", reason: "Los cambios van en una rama y Pull Request; nunca directamente a main." };
  }
  if (safeTypes.has(action.type)) return { approved: true, status: "allowed", reason: "Acción local de solo lectura o preparación." };
  if (!approvalTypes.has(action.type)) return { approved: false, status: "approval_required", reason: "La acción no está reconocida; hace falta revisión y aprobación explícita." };
  if (action.approved !== true) return { approved: false, status: "approval_required", reason: "Falta la aprobación explícita del usuario." };
  return { approved: true, status: "approved", reason: "Aprobación explícita recibida." };
}

export async function assessAction(action) {
  await readMemory(import.meta.url);
  const result = reviewAction(action);
  await appendAgentLog(import.meta.url, `Revisión de acción: ${result.status}.`);
  return result;
}

export async function run(input) {
  await readMemory(import.meta.url);
  const result = reviewAction(typeof input === "object" ? input : {});
  await appendAgentLog(import.meta.url, `Consulta de seguridad: ${result.status}.`);
  return { reply: result.reason, ...result };
}

import { appendFile } from "node:fs/promises";
import { appendAgentLog, readMemory } from "../../runtime.js";
import { assessAction } from "../guardian/guardian.js";

export async function run(input, options = {}) {
  const memory = await readMemory(import.meta.url);
  const request = String(input ?? "").trim();
  const wantsToSave = /\b(recuerda que|guarda en memoria|memoriza)\b/i.test(request);
  if (wantsToSave) {
    const approval = await assessAction({ type: "persist_memory", approved: options.approved === true }, options);
    if (!approval.approved) {
      await appendAgentLog(import.meta.url, "Se solicitó autorización antes de guardar un recuerdo.");
      return { reply: "Guardaré ese recuerdo solo después de su aprobación explícita.", status: "approval_required" };
    }
    const note = request.replace(/^\s*(recuerda que|guarda en memoria|memoriza)\s*/i, "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (!note) return { reply: "Señor, no recibí un recuerdo para guardar.", status: "empty" };
    await appendFile(new URL("../../MEMORIA.md", import.meta.url), `\n- ${new Date().toISOString()}: ${note}\n`, "utf8");
    await appendAgentLog(import.meta.url, "Se agregó un recuerdo con aprobación explícita.");
    return { reply: "El recuerdo quedó agregado a MEMORIA.md.", status: "saved" };
  }
  const terms = request.toLocaleLowerCase("es").split(/\s+/).filter((term) => term.length > 3);
  const matches = memory.split("\n").filter((line) => terms.some((term) => line.toLocaleLowerCase("es").includes(term)));
  await appendAgentLog(import.meta.url, "Se consultó la memoria sin modificarla.");
  return { reply: matches.length ? `Encontré esto en su memoria: ${matches.join(" ")}` : "No encontré ese dato en MEMORIA.md.", status: "read_only" };
}

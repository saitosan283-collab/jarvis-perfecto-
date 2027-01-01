import { open, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { appendAgentLog, readMemory } from "../../runtime.js";
import { assessAction } from "../guardian/guardian.js";

const workspace = resolve(dirname(fileURLToPath(import.meta.url)), "workspace");

export async function createLocalFile(relativePath, content, options = {}) {
  await readMemory(import.meta.url);
  const approval = await assessAction({ type: "write_files", approved: options.approved === true }, options);
  if (!approval.approved) return { status: "approval_required", reply: "Señor, GUARDIAN solicita aprobación antes de crear archivos." };
  const filename = String(relativePath ?? "").trim();
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,99}$/u.test(filename)) {
    throw new Error("MANOS acepta un nombre de archivo simple, sin rutas ni carpetas.");
  }
  const target = resolve(workspace, filename);
  await mkdir(workspace, { recursive: true });
  const handle = await open(target, "wx");
  try {
    await handle.writeFile(String(content ?? ""), "utf8");
  } finally {
    await handle.close();
  }
  return { status: "created", reply: "El archivo nuevo quedó en el espacio local de MANOS.", path: target };
}

export async function run(input, options = {}) {
  await readMemory(import.meta.url);
  await appendAgentLog(import.meta.url, "Se revisó una solicitud de acción local; no se abrió una app ni se usó la web.");
  if (options.action?.type === "create_file") return createLocalFile(options.action.path, options.action.content, options);
  return {
    reply: "Puedo crear archivos nuevos únicamente en el espacio aislado de MANOS con su aprobación. La búsqueda web y abrir aplicaciones no están conectadas en esta versión.",
    status: "capability_limited",
  };
}

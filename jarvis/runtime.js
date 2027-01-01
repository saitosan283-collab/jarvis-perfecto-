import { appendFile, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

export async function readMemory(agentUrl) {
  const memoryPath = resolve(root, "MEMORIA.md");
  return readFile(memoryPath, "utf8");
}

export async function appendAgentLog(agentUrl, entry) {
  const agentDirectory = dirname(fileURLToPath(agentUrl));
  const logPath = resolve(agentDirectory, "LOG.md");
  const allowedRoot = resolve(root, "agents") + "/";
  if (!logPath.startsWith(allowedRoot)) throw new Error("Ruta de LOG.md fuera de agents.");
  const line = `- ${new Date().toISOString()} — ${entry}\n`;
  await appendFile(logPath, line, "utf8");
}

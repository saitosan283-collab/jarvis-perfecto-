-- JARVIX D1 Schema (binding: DB, database: jarvix-db)
-- IMPORTANTE: NO borra las 4 tablas existentes. Solo crea si no existen.

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER UNIQUE NOT NULL,
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  body TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  due_at TEXT DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- ============================================================
-- NUEVA TABLA OPCIONAL PARA MEMORIA JARVIX (retención 6 meses / 180 días)
-- Ejecuta este bloque en tu base D1 `jarvix-db` para habilitar memoria persistente:
-- ============================================================
CREATE TABLE IF NOT EXISTS memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'nota',
  content TEXT NOT NULL,
  contact_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT DEFAULT (datetime('now', '+180 days')),
  FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON messages(chat_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reminders_done_due ON reminders(done, due_at);
CREATE INDEX IF NOT EXISTS idx_memories_expires ON memories(expires_at);

-- Sistema de agentes de JARVIS (100 filas D1: 1 capitan, 22 lideres, 77 trabajadores en cinco areas).
-- El Panel muestra 10 extras informativos adicionales que no se guardan en esta tabla.
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  area TEXT NOT NULL,
  jefe_directo_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
  rango TEXT NOT NULL CHECK (rango IN ('capitan', 'lider', 'trabajador')),
  tarea TEXT NOT NULL,
  valor_generado REAL NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'active' CHECK (estado IN ('active', 'paused')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agents_boss ON agents(jefe_directo_id);
CREATE INDEX IF NOT EXISTS idx_agents_status_rank ON agents(estado, rango);

CREATE TABLE IF NOT EXISTS agent_proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
  contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  contenido TEXT NOT NULL DEFAULT '',
  source_key TEXT UNIQUE,
  estado TEXT NOT NULL DEFAULT 'pending' CHECK (estado IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  approved_at TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_agent_proposals_state ON agent_proposals(estado, created_at DESC);

CREATE TABLE IF NOT EXISTS agent_finances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
  contact_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('income', 'receivable')),
  amount REAL NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'NIO',
  description TEXT NOT NULL,
  due_at TEXT DEFAULT '',
  paid INTEGER NOT NULL DEFAULT 0 CHECK (paid IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agent_finances_kind_date ON agent_finances(kind, created_at DESC, paid);

CREATE TABLE IF NOT EXISTS agent_notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reminder_id INTEGER NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  notify_on TEXT NOT NULL,
  title TEXT NOT NULL,
  due_at TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (reminder_id, notify_on)
);

CREATE TABLE IF NOT EXISTS agent_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_date TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('manana', 'noche')),
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (report_date, slot)
);

-- Diagnóstico de proveedores y registro acotado de errores del Worker.
CREATE TABLE IF NOT EXISTS jarvis_diagnostics (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS jarvis_error_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

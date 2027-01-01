# Guía sencilla: todos los agentes

JARVIS conserva el proyecto actual. Estos agentes son módulos locales y no
sustituyen las pantallas, el Worker ni el CRM que ya existen. El orquestador es
la única interfaz conversacional: siempre se dirige a usted como **Señor**.

## Los diez agentes

| Agente | Trabajo y límites |
|---|---|
| Jefe | Lee la memoria, decide el orden y envía el pedido al agente correcto. |
| Memoria | Lee `MEMORIA.md`; solo agrega recuerdos con aprobación y nunca los borra. |
| Calendario | Ofrece la rutina de 6:00, 9:00, 12:00, 18:00 y 21:00 como plan local; no crea notificaciones externas. |
| Ventas | Calcula ventas con cifras proporcionadas; no inventa farmacias ni contacta clientes. |
| Código | Prepara explicaciones y planes; no elimina funciones ni modifica el proyecto sin aprobación. |
| Voz | Prepara texto para voz; el navegador solo lo reproduce tras una acción del usuario. |
| Manos | Solo puede crear archivos nuevos dentro de su espacio y con aprobación. No abre aplicaciones ni tiene búsqueda web conectada. |
| Conocimiento | Comparte una lección breve; no guarda datos personales por su cuenta. |
| Guardián | Bloquea credenciales y acciones directas a `main`; pide aprobación para acciones riesgosas. |
| Auto-Mejora | Detecta errores repetidos y propone rama `auto-fix-fecha` + PR; no hace push ni merge. |

Cada agente lee `MEMORIA.md` antes de actuar y añade una línea sin contenido
personal a su propio `LOG.md`. Solo Memoria escribe `MEMORIA.md`; ningún agente
borra recuerdos. Los ejemplos de calendario y porcentajes son una propuesta,
no una operación financiera.

## Repositorios de referencia

Se tomaron como referencia de arquitectura, límites y organización. Las 28
referencias están vendorizadas en `jarvis/vendor/`, con su origen, revisión y
licencia documentados en cada `VENDOR.md`. Solo se excluyen `.git`,
`node_modules`, `dist`, `build`, `.mp4` y `.zip`; `openSmith` contiene solo su
`VENDOR.md` porque no tiene archivo `LICENSE`. Para Supermemory se usó el
repositorio canónico `supermemoryai/supermemory`, ya que la URL listada abajo
devuelve 404.

### Jefe y orquestación

- [OpenJarvis](https://github.com/open-jarvis/OpenJarvis)
- [CowAgent](https://github.com/zhayujie/CowAgent)
- [Leon](https://github.com/leon-ai/leon)
- [OpenClaw](https://github.com/openclaw/openclaw)
- [MIRA](https://github.com/Vexillon-ai/MIRA)
- [personal-agent-template](https://github.com/vercel-labs/personal-agent-template)
- [lolabot](https://github.com/23blocks-OS/lolabot)
- [gbot](https://github.com/omrylcn/gbot)

### Memoria

- [mem0](https://github.com/mem0ai/mem0)
- [Graphiti](https://github.com/getzep/graphiti)
- [Hindsight](https://github.com/hindsightai/hindsight)
- [MemPalace](https://github.com/MemPalace/mempalace)
- [Cognee](https://github.com/topoteretes/cognee)
- [memU](https://github.com/NevaMind-AI/memU)
- [claude-mem](https://github.com/thedotmack/claude-mem)
- [LangMem](https://github.com/langchain-ai/langmem)
- [Supermemory](https://github.com/supermemory-ai/supermemory)
- [Letta](https://github.com/letta-ai/letta)
- [mnemory](https://github.com/fpytloun/mnemory)
- [memora](https://github.com/lian84/memora)

### Voz

- [Jarvis](https://github.com/judejulius/jarvis)
- [Jarvis-Live](https://github.com/samukbg/Jarvis-Live)
- [sukeesh/Jarvis](https://github.com/sukeesh/Jarvis)

### Manos y automatización

- [nanobot](https://github.com/HKUDS/nanobot)
- [Microsoft JARVIS](https://github.com/microsoft/JARVIS)
- [openSmith](https://github.com/zyt2000123/openSmith)

### Conocimiento

- [AgenticMemory](https://github.com/WujiangXu/AgenticMemory)
- [Memvid](https://github.com/memvid/memvid)

Calendario, Ventas, Código, Guardián y Auto-Mejora reutilizan las capacidades
locales ya presentes en JARVIS y aplican las mismas reglas de aprobación.

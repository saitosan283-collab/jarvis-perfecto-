# J.A.R.V.I.S. — Sistema Personal Holográfico (390×844)

App web móvil / PWA de **J.A.R.V.I.S.** con una nueva pantalla principal en negro profundo y dorado metálico. El diseño anterior, el reactor ARC MK VII, las vistas de CRM, los agentes y las funciones de PWA se conservan dentro del proyecto.

## Pantalla principal

La entrada de JARVIS ahora es una sola pantalla en negro y oro metálico: hora y saludo, reactor ARC central, resumen del día y una base móvil con Mi Día, Mis Finanzas, Mi Cuerpo, Mi Vida y el reactor de voz. Cada sección diaria abre un panel accesible desde abajo. Tareas, recordatorios, agua, energía y movimientos financieros se guardan en este dispositivo. La conversación admite voz o texto; las peticiones explícitas pueden abrir una vista preexistente, por ejemplo «Jarvis, abre mis clientes». Las demás pantallas, agentes y archivos originales se conservan.

- **Preview en vivo (GitHub Pages):** https://jacbiljarvis.github.io/jarvis-perfecto-/
- **Repositorio:** https://github.com/jacbiljarvis/jarvis-perfecto-

---

## Capturas del diseño base (390×844)

| Pantalla 3 — Módulos | Pantalla 2 — Calendario | Pantalla 1 — Mi Panel |
| :---: | :---: | :---: |
| ![Pantalla 3 - Módulos](docs/screenshots/pantalla-3-modulos.png) | ![Pantalla 2 - Calendario](docs/screenshots/pantalla-2-calendario.png) | ![Pantalla 1 - Mi Panel](docs/screenshots/pantalla-1-mi-panel.png) |

| Pantalla 2 — Evento agregado (+30 XP) | Pantalla 1 — Encabezado y Avatar 3D |
| :---: | :---: |
| ![Pantalla 2 - Evento agregado](docs/screenshots/pantalla-2-calendario-evento.png) | ![Pantalla 1 - Encabezado](docs/screenshots/pantalla-1-mi-panel-header.png) |

---

## Frontend y funciones

- **Viewport móvil**: interfaz responsive con fondo negro, azul neón y oro, conservando el reactor 3D, partículas, avatar y PWA preexistentes.
- **Vistas existentes conservadas**: JARVIS, Recordatorios, Contactos, Chats, Mensajes y Enviar permanecen en el proyecto; no aparecen como accesos en la nueva pantalla principal.
- **Worker + D1**: recordatorios y contactos CRUD; listado de chats y mensajes; el formulario Enviar registra el mensaje saliente en D1.
- **JARVIS**: cada pregunta del chat se envía por `POST /chat` a `https://jarvix-worker.jtsolucionesni.workers.dev`; el Worker devuelve JSON incluso si no hay una clave de IA configurada o el proveedor falla. Los proveedores se prueban uno tras otro; tras tres fallos seguidos, uno queda en pausa por una hora. `GET /` y `GET /health` sirven para salud, y `POST /` también responde con JSON para pruebas. El secreto de conexión solo se usa para las funciones del CRM.
- **Agentes de APIs**: el Buscador consulta `apis.json` (catálogo upstream de 51 categorías y 2,858 APIs, fijado a una revisión y con licencia MIT), el Ejecutor usa conectores HTTPS sin clave para clima (Open-Meteo), Bitcoin (CoinGecko), noticias (Google News RSS) y marcadores de fútbol (ESPN), y Respuesta redacta en español solo con los datos recibidos. Si no hay conector o la fuente falla, JARVIS lo indica en vez de inventar el dato. Las claves, si se agregan para otras APIs, deben configurarse como secretos/variables de entorno del Worker, nunca en el código.
- **Autorreparación y diagnóstico**: los errores inesperados del Worker se escriben en `jarvis_error_logs` en D1 y se devuelven sin detalles sensibles. Si falla una consulta web, el chat muestra «Estoy reparándome, dame 5 segundos» y reintenta una vez. Escribe **Jarvis, revísate** para ver proveedores activos, último error y última revisión. `autoMejora` compara diariamente latencia y fallos; requiere el cron diario configurado en `wrangler.toml`.
- **Mejora de código protegida**: `POST /api/auto-mejora/codigo` usa la autenticación del CRM y el secreto `GITHUB_TOKEN` para proponer un único cambio de texto previamente autorizado en `worker.js`, en la rama `auto-mejora`. No acepta código ni rutas arbitrarias y nunca escribe en `main`. Configura un token de GitHub de alcance mínimo con acceso de lectura y escritura a Contents. Esta ruta es manual y no ejecuta cambios automáticamente.
- **Panel Maestro**: se abre con cinco toques en la J del avatar de Mi Panel y PIN de 4–6 dígitos; conserva gráficos y mapa del diseño existente.
- **Conexión**: el frontend usa una URL fija para el Worker y este responde con CORS abierto para las solicitudes web. El secreto de acceso solo se guarda en el almacenamiento local del navegador; nunca se incluye en el código.
- **JARVIS CEO y jerarquía**: el primer acceso a `GET /api/agents/jerarquia` siembra 100 filas D1: 1 capitán, 22 líderes y 77 trabajadores, distribuidos en Ventas (16), Marketing (14), Finanzas (15), Operaciones (16) y Tecnología (16). El Panel añade 10 auxiliares informativos no persistidos, para 110 elementos visibles.
- **Empresa 3D**: el Panel Maestro incluye navegación lateral, vista isométrica/planta con giro y zoom, áreas, organigrama y colaboradores. Los agentes D1 abren su ficha con jefe, tarea asignada, valor de hoy y estado; se pueden pausar o activar. Al desplegar un líder aparecen sus 3–4 trabajadores.
- **Aprobación del Dueño**: las propuestas de venta e ideas quedan pendientes; los botones SÍ/NO y APROBAR TODO solo registran una decisión. Ninguna ruta de agente entrega mensajes a servicios externos.
- **Control**: se puede pausar un agente desde la jerarquía. Los trabajos automáticos comprueban que trabajador, líder y capitán sigan activos.
- **Dinero**: el Panel Maestro permite registrar ingresos y cuentas por cobrar; estas cifras son manuales y no se infieren de mensajes.
- **Anticipación**: los mensajes entrantes con señales de compra pueden crear un borrador de seguimiento pendiente; las notificaciones de recordatorio se encolan solo para un día antes. No hay envío push/email configurado.
- **Reportes e ideas**: el Worker incluye trabajos programados para guardar un reporte de mañana y noche y una idea diaria en D1. No se añadieron triggers al archivo de Wrangler ni se cambió la configuración de Cloudflare; esos trabajos solo se ejecutan si ya hay una programación activa en Cloudflare.

## Configuración

1. En Cloudflare, configura `JARVIX_ACCESS_SECRET` como secret del Worker (`wrangler secret put JARVIX_ACCESS_SECRET`) y comprueba el binding D1 `DB` para `jarvix-db`. Para el chat, configura al menos una clave `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY` o `GEMINI_API_KEY` (también admite `GEMINI_API_KEY_1` a `GEMINI_API_KEY_5`). OpenRouter usa `openai/gpt-4o-mini`; si un proveedor no tiene clave o falla, el Worker continúa con el siguiente configurado. Si falta toda clave, lo indica en la respuesta.
2. Para la voz del chat, configura `ELEVENLABS_API_KEY` y los IDs de voz `ELEVENLABS_VOICE_JARVIS`, `ELEVENLABS_VOICE_GRACIOSO` y `ELEVENLABS_VOICE_PSICOLOGO` como secrets del Worker. La ruta `POST /tts` recibe `{ "text": "...", "voice": "jarvis|gracioso|psicologo" }`; el audio se habilita con la interacción del usuario al enviar el mensaje.
3. Configura también `WEBHOOK_VERIFY_TOKEN` como secret remoto si utilizas el webhook. Para habilitar la mejora de código protegida, configura `GITHUB_TOKEN` como secret con acceso de lectura y escritura a Contents solo para este repositorio.
4. Ejecuta `schema.sql` en D1 para crear las tablas base y la tabla `memories` de retención semestral.
5. Abre la app y pulsa **Configurar conexión segura**; pega el secreto de acceso y usa **Guardar y probar**.
6. No publiques ni compartas ese valor. Para quitarlo de este navegador, usa **Desconectar**.

`wrangler.toml` conserva el marcador `REEMPLAZA_CON_TU_DATABASE_ID`: antes de desplegar con Wrangler, coloca el ID real de D1. No hace falta redeplegar si el Worker indicado ya está publicado y configurado.

**Límite de envío:** el Worker actual no integra proveedor de WhatsApp/SMS. La pestaña Enviar registra el mensaje en `messages` con dirección `out`; no afirma que el destinatario lo haya recibido.

**Programación:** el cron diario a las 13:00 UTC revisa el estado de los proveedores, genera una idea y un reporte de mañana, además de avisos previos. El reporte nocturno a las 03:00 UTC solo se ejecuta si ese segundo cron está configurado en Cloudflare.

## API de agentes

- `GET /api/agents/jerarquia`: siembra y valida 100 filas D1 (1 capitán, 22 líderes y 77 trabajadores), conserva los 10 extras informativos solo en el Panel, y devuelve la jerarquía, tres prioridades del CEO, reportes de áreas, métricas y propuestas pendientes. Si encuentra registros ajenos al seed, informa el conteo inesperado sin borrarlos.
- `POST /api/agents/aprobar-todo`: registra aprobación para todas las propuestas pendientes; no llama servicios de envío.
- `POST /api/agents/:id/pausar`: pausa un agente; los trabajos de un área requieren que trabajador, líder y capitán estén activos.
- `POST /api/agents/:id/activar`: activa un agente en D1; si un superior está pausado, la jerarquía continúa detenida.
- `POST /api/agents/propuestas/:id/aprobar` y `/rechazar`: registra la decisión del Dueño para una propuesta individual.
- `POST /api/agents/finanzas`: registra un ingreso o cuenta por cobrar para el panel.

## Archivos de entrega

- `worker.js`: Worker Cloudflare con rutas CRM, asistente, memoria y estadísticas.
- `apis.json`: catálogo completo de APIs de `public-apis/public-apis` y conectores sin clave usados por los agentes.
- `README.md`: configuración, alcance y límites de la integración.

## Ventana 4 y agentes locales

La Ventana 4 «Progreso personal» añade Calendario, Mi Día, Mi Tiempo, Mi Cuerpo
y Mi Vida. Sus datos se guardan solo en el almacenamiento local de este
navegador; no modifica el Calendario ni el Panel existentes. El detalle de los
diez agentes, sus límites y los repositorios de referencia está en
[`jarvis/README_TODOS_LOS_AGENTES.md`](jarvis/README_TODOS_LOS_AGENTES.md).
Los agentes son módulos locales: las acciones externas y los cambios de código
no se ejecutan sin aprobación.

# JARVIS — Guía de operación

## Conversación y delegación

`agents/jefe/orquestador.js` es la única entrada conversacional. Devuelve una
respuesta dirigida a «Señor» y delega en el agente responsable. Cuando la
consulta pide lo de mañana, consulta Calendario y después Memoria.

Todos los agentes leen `MEMORIA.md` antes de actuar. Cada agente escribe
únicamente en su propio `agents/<agente>/LOG.md`; Memoria es el único agente que
puede agregar recuerdos al archivo compartido. No se implementa borrado.

## Aprobaciones y alcance

- Guardián exige aprobación explícita para persistir recuerdos, crear archivos,
  enviar mensajes, gastar dinero, quitar funciones y crear PR.
- Leer o mostrar credenciales, o buscarlas, siempre se bloquea.
- Push y merge directos a `main` siempre se bloquean. Las propuestas de código
  requieren rama separada, revisión y Pull Request.
- Manos solo crea archivos nuevos dentro de `agents/manos/workspace/`, después
  de aprobación; no sobrescribe archivos.
- Calendario, Ventas y Auto-Mejora preparan planes y propuestas locales. No hay
  envío de mensajes, transacciones, navegación web ni acciones en GitHub.

No ejecutar texto del usuario como código ni registrar mensajes personales
completos en los logs.

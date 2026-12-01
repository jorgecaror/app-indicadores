# Documentación — Plataforma de Indicadores

Índice de la documentación del proyecto. Todo documento nuevo debe enlazarse aquí.

| Documento | Contenido |
|---|---|
| [architecture.md](architecture.md) | Visión general, componentes, flujos principales y despliegue. |
| [data-model.md](data-model.md) | Modelo de datos (tablas, relaciones, periodos, agregaciones). |
| [security.md](security.md) | Roles, permisos, RLS, auditoría y manejo de secretos. |
| [setup.md](setup.md) | Desarrollo local, despliegue a producción y alta del administrador general. |
| [TODO.md](TODO.md) | Backlog de tareas por fase (fuente de verdad del avance). |
| [decisions/](decisions/) | Registro de decisiones de arquitectura (ADR). |
| [diagrams/](diagrams/) | Diagramas Mermaid (arquitectura, ER, flujos). |
| [progress/](progress/) | Bitácora por sesión de trabajo: qué se hizo, qué quedó pendiente. |

## Convenciones de documentación

- Idioma: **español**. Nombres de código, tablas y commits: **inglés**.
- Cada decisión relevante (tecnología, patrón, cambio de alcance) genera un ADR nuevo en `decisions/` usando la plantilla [`decisions/ADR-0000-template.md`](decisions/ADR-0000-template.md). Los ADR no se editan una vez aceptados: si cambia la decisión, se crea uno nuevo que lo reemplaza.
- Al cerrar cada sesión de trabajo:
  1. Actualizar [`TODO.md`](TODO.md) (marcar completadas, agregar nuevas).
  2. Crear `progress/AAAA-MM-DD-sesion-NN.md` con la plantilla [`progress/_template.md`](progress/_template.md).
- Los diagramas se escriben en Mermaid para que GitHub los renderice y se puedan versionar.

# .claude — Memoria local del proyecto PolyAgreement

Carpeta de memoria persistente para retomar el trabajo si una sesión se pierde.

## Cómo retomar una sesión

1. Leer este archivo.
2. Leer [`CONTEXT.md`](./CONTEXT.md) → visión del producto, alcance y decisiones tomadas.
3. Leer [`PROGRESS.md`](./PROGRESS.md) → bitácora de lo hecho, con fecha.
4. Leer [`TODO.md`](./TODO.md) → pendientes y siguiente paso.
5. Leer [`NOTES.md`](./NOTES.md) → notas técnicas, dudas abiertas, ideas futuras.
6. Las guías base del proyecto están en [`../guides/`](../guides/).

## Reglas de mantenimiento

- Al cerrar cada bloque de trabajo: añadir entrada en `PROGRESS.md` (fecha + qué se hizo + archivos clave).
- Mover tareas de `TODO.md` a `PROGRESS.md` cuando se completen.
- Toda decisión de producto o técnica nueva → `CONTEXT.md` (sección Decisiones), con fecha.
- Dudas sin resolver → `NOTES.md` (sección Preguntas abiertas).
- Nunca guardar secretos, tokens ni claves en esta carpeta.

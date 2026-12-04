# Mi recuperación

App instalable (PWA) para seguir la Fase 1 de la recuperación del hombro: lo que toca cada día con su muñeco animado, la prueba de la mañana con su semáforo, el registro de series, peso y dolor, y la gráfica de progreso.

- Funciona sin internet: todo queda en caché al abrirla la primera vez.
- Los datos personales no se guardan en este repo público: se sincronizan con un repo privado aparte, con una clave que solo vive en el teléfono.
- Los avisos los envía GitHub Actions desde ese repo privado (`plantillas/avisos.yml` y `plantillas/avisos.mjs` se copian allí al activarlos).

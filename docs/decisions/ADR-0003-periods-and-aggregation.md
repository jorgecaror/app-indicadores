# ADR-0003: Frecuencia por indicador y agregación configurable

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
Se requieren informes semanales, mensuales, trimestrales, semestrales y anuales. Los indicadores tienen naturalezas distintas (asistencia semanal vs. metas anuales).

## Decisión
- Cada indicador define su **frecuencia de captura** y su **nivel de captura** (`organization`, `ward`, `stake`).
- Los periodos se identifican por su fecha de inicio (`period_start`), normalizada en la BD con `period_start(fecha, frecuencia)`.
- Los informes en frecuencias mayores se calculan agregando con el método del indicador: `sum`, `avg`, `last`, `max`, `min`, `count_true`, `pct_true`.
- La consolidación hacia unidades superiores (organización → barrio → estaca) usa el mismo método.
- La semana inicia en **domingo** por defecto (configurable en `app_settings.week_start`). Una semana pertenece al mes en que comienza.

## Alternativas consideradas
- Captura independiente por cada frecuencia: duplica el ingreso de datos y genera inconsistencias.
- Modelo mixto (captura + valores directos en periodos mayores): más complejo; se puede agregar después si surge la necesidad.

## Consecuencias
- (+) Un único dato por periodo de captura, sin inconsistencias.
- (−) `avg` sobre unidades es un promedio simple (no ponderado). Si se necesitan ratios ponderados, se modelarán como indicadores derivados en una fase futura.
- (−) No se permite cambiar la frecuencia, el nivel o el tipo de un indicador que ya tiene datos (se debe crear uno nuevo).

# ADR-0007: Exportación a Excel en el cliente con ExcelJS

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
Se requiere exportar los datos aplicando los filtros activos.

## Decisión
Generar el `.xlsx` en el navegador con **ExcelJS** a partir del mismo resultado que alimenta la tabla/gráfico (misma RPC, mismos filtros, misma RLS). El libro incluye una hoja `Datos` y una hoja `Filtros` con los parámetros usados, la fecha y el usuario que lo generó.

## Alternativas consideradas
- SheetJS (paquete `xlsx` en npm): la versión publicada en npm está desactualizada y con vulnerabilidades conocidas.
- Exportación en Edge Function: innecesaria para los volúmenes esperados.

## Consecuencias
- (+) Sin backend adicional; los datos exportados respetan RLS automáticamente.
- (−) Para volúmenes muy grandes (>100k filas) podría requerirse paginar o mover a servidor.

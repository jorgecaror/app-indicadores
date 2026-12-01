# ADR-0006: Gráficos con Apache ECharts

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
Los gráficos deben ser parametrizables por el administrador: barras, líneas, áreas, torta, apiladas, real vs. meta y mapas de calor, con buen rendimiento y exportación a imagen.

## Decisión
Usar **Apache ECharts** (con un wrapper React propio liviano) y describir cada gráfico con un `config` JSON almacenado en `chart_definitions`, traducido a opciones de ECharts por funciones puras testeables.

## Alternativas consideradas
- Recharts: API React agradable, pero menos tipos de gráfico (heatmap) y peor rendimiento con muchas series.
- Chart.js: configuración declarativa más limitada para combinaciones.

## Consecuencias
- (+) Amplio catálogo, `saveAsImage` incluido, configuración serializable a JSON.
- (−) Bundle más pesado: se importa modularmente (`echarts/core`) y se carga de forma diferida en las rutas de informes.

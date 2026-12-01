# ADR-0005: Ruteo de la SPA en GitHub Pages

- **Estado**: Aceptado (el uso de PKCE fue reemplazado por ADR-0009)
- **Fecha**: 2026-12-01

## Contexto
GitHub Pages no soporta reescrituras de rutas: una recarga en `/app/informes` devuelve 404. El magic link de Supabase redirige con parámetros (`?code=` en flujo PKCE).

## Decisión
- `BrowserRouter` con `basename = import.meta.env.BASE_URL` y `base` de Vite = `/<repo>/` (variable `VITE_BASE_PATH`).
- En el build se copia `index.html` a `404.html`, de modo que cualquier ruta profunda carga la SPA.
- Flujo de auth PKCE (`flowType: "pkce"`), redirect a `<base>auth/callback`.

## Alternativas consideradas
- `HashRouter`: funciona sin trucos, pero el fragmento `#` entra en conflicto con tokens de auth en el hash y produce URLs menos limpias.

## Consecuencias
- (+) URLs limpias y compatibles con el callback de auth.
- (−) Las rutas profundas responden con HTTP 404 (con contenido correcto). Aceptable para una app interna no indexada.

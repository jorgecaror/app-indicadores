// GitHub Pages no reescribe rutas: copiamos index.html a 404.html para que
// cualquier ruta profunda cargue la SPA (ver docs/decisions/ADR-0005).
import { copyFileSync } from 'node:fs'

copyFileSync('dist/index.html', 'dist/404.html')
console.log('spa-fallback: dist/404.html creado')

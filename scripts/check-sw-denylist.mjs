// Toda ruta que vercel.json manda a una función (api/*) debe estar en la lista de
// exclusión del service worker (navigateFallbackDenylist de vite.config.ts). Si
// no, quien ya visitó el sitio recibe el shell del SPA en vez de la función: así
// /r/<código> salió como 404 para todo el que tenía sesión (2026-11-29).
// Se ejecuta en `npm run build` y falla el build si falta alguna.
import { readFileSync } from 'node:fs';

// Rutas de función que NO son navegaciones de página o que el SPA pinta bien.
const EXEMPT = new Map([
  ['/logos/:file', 'imagen, no navegación'],
  ['/status', 'el SPA tiene /status; la función es la versión prerenderizada'],
]);

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const block = vite.match(/navigateFallbackDenylist:\s*\[([\s\S]*?)\]\s*,/);
if (!block) throw new Error('No encuentro navigateFallbackDenylist en vite.config.ts');
const denylist = [...block[1].matchAll(/^\s*\/(.+)\/,?\s*$/gm)].map((m) => new RegExp(m[1]));

const missing = vercel.rewrites
  .filter((r) => r.destination.startsWith('/api/') && !EXEMPT.has(r.source))
  .map((r) => r.source)
  .filter((src) => {
    const sample = src.replace(/:([a-z]+)/gi, 'x1');
    return !denylist.some((re) => re.test(sample));
  });

if (missing.length) {
  console.error(`✖ Rutas de función sin exclusión en el service worker:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ service worker: ${denylist.length} exclusiones cubren las rutas de función`);

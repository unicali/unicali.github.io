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

// ── Caché en tiempo de ejecución contra la CSP (2026-12-19) ───────────────────
// Cuando el service worker intercepta una petición, la repite él con fetch(), y
// ESE fetch se rige por `connect-src`, no por img-src/font-src/style-src. Un
// host que el SW intercepta y connect-src no permite sale `net::ERR_FAILED`
// para todo el que tiene el SW instalado: así se rompieron las fotos del Muro
// (media.unicali.app) y las tipografías (fonts.googleapis/gstatic).
//  1. Una regla por tipo de recurso (`request.destination`) debe limitarse al
//     propio origen (`sameOrigin`): no puede saber qué hosts va a tocar.
//  2. Todo host escrito en una regla debe estar en connect-src.
const rc = vite.match(/runtimeCaching:\s*\[([\s\S]*?)\n\s{8}\],/);
if (!rc) throw new Error('No encuentro runtimeCaching en vite.config.ts');
const patterns = [...rc[1].matchAll(/urlPattern:\s*([\s\S]*?),\s*\n\s*handler:/g)].map((m) => m[1]);
const csp = vercel.headers
  .flatMap((h) => h.headers)
  .find((h) => h.key.toLowerCase() === 'content-security-policy')?.value ?? '';
const connect = (csp.match(/connect-src([^;]*)/)?.[1] ?? '').trim().split(/\s+/);
const problems = [];
for (const p of patterns) {
  if (/destination/.test(p) && !/sameOrigin/.test(p)) {
    problems.push(`regla por tipo de recurso sin sameOrigin: ${p.trim()}`);
  }
  // Hosts escritos en la regla, en forma de regex (fonts\.(googleapis|gstatic)\.com).
  const hostRe = p.match(/https:\\\/\\\/([^/]+?)\\\//);
  if (hostRe) {
    const expanded = expandAlternation(hostRe[1].replace(/\\\./g, '.'));
    for (const host of expanded) {
      if (!connect.includes(`https://${host}`)) {
        problems.push(`el SW intercepta https://${host} y connect-src no lo permite`);
      }
    }
  }
}
if (problems.length) {
  console.error(`✖ Caché del service worker incompatible con la CSP:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ service worker: ${patterns.length} reglas de caché compatibles con connect-src`);

/** `fonts.(googleapis|gstatic).com` → ['fonts.googleapis.com', 'fonts.gstatic.com'] */
function expandAlternation(s) {
  const m = s.match(/\(([^()]*)\)/);
  if (!m) return [s];
  return m[1].split('|').flatMap((alt) => expandAlternation(s.replace(m[0], alt)));
}

// Genera dist/sitemap-core.xml desde el manifiesto de rutas (src/data/routes.json),
// que es la misma fuente que consumen src/App.tsx y scripts/prerender.mjs.
//
// Sustituye al public/sitemap.xml escrito a mano, que tenía tres defectos:
//   - /status faltaba (estaba prerenderizado pero no publicado),
//   - /reseñas iba en UTF-8 crudo, forma que no acierta el fichero estático en
//     Vercel, así que los crawlers recibían el HTML del home,
//   - todos los lastmod congelados en 2026-07-11.
//
// (Y en diciembre de 2026, de nuevo todos iguales: ver shallowBoundary.)
//
// El lastmod sale de la fecha del último commit que tocó el fichero de la
// página, no de la fecha de build: así solo cambia cuando el contenido cambia.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://www.unicali.app';
const DIST = path.resolve(process.cwd(), 'dist');

const manifest = JSON.parse(readFileSync(new URL('../src/data/routes.json', import.meta.url), 'utf-8'));

// Los caracteres no ASCII van percent-encoded; encodeURIComponent por segmento
// para no destrozar las barras.
const absoluteUrl = (routePath) => SITE_URL + routePath.split('/').map(encodeURIComponent).join('/');

const BUILD_DATE = new Date().toISOString().slice(0, 10);

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// Commits frontera de un clon superficial (Vercel y actions/checkout clonan con
// poca historia). En un clon así, `git log -1 -- fichero` devuelve el commit más
// viejo que se descargó para todo fichero que no cambió desde entonces: todas las
// páginas salían con la misma fecha (la del último despliegue), y un lastmod que
// miente hace que Google deje de fiarse del sitemap entero. Si el commit que
// encontramos es frontera, la fecha real es desconocida: mejor no publicar lastmod.
function shallowBoundary() {
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'true') return new Set();
    const file = git('rev-parse', '--git-path', 'shallow');
    return new Set(readFileSync(file, 'utf-8').split('\n').filter(Boolean));
  } catch {
    return new Set();
  }
}
const BOUNDARY = shallowBoundary();

/** Fecha del último commit que tocó la página, o null si no se puede saber. */
function lastModified(sourceFile) {
  if (!sourceFile) return BUILD_DATE;
  try {
    const [hash, iso] = git('log', '-1', '--format=%H %cI', '--', sourceFile).split(' ');
    if (!hash || BOUNDARY.has(hash)) return null;
    return iso.slice(0, 10);
  } catch {
    // Sin git: no hay fecha fiable.
    return null;
  }
}

const entries = manifest.routes
  .filter((r) => r.sitemap)
  .map((r) => ({ ...r, lastmod: lastModified(r.source) }))
  .sort((a, b) => b.sitemap.priority - a.sitemap.priority);

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries.map((r) =>
    [
      '  <url>',
      `    <loc>${absoluteUrl(r.path)}</loc>`,
      ...(r.lastmod ? [`    <lastmod>${r.lastmod}</lastmod>`] : []),
      `    <changefreq>${r.sitemap.changefreq}</changefreq>`,
      `    <priority>${r.sitemap.priority.toFixed(1)}</priority>`,
      '  </url>',
    ].join('\n'),
  ),
  '</urlset>',
  '',
].join('\n');

// Es un trozo del indice: /sitemap.xml lo sirve api/sitemap.ts, que ademas lista
// el trozo de las paginas programaticas leyendolas de la base. Asi publicar
// contenido nuevo no exige un redeploy para que aparezca en el sitemap.
writeFileSync(path.join(DIST, 'sitemap-core.xml'), xml, 'utf-8');
const undated = entries.filter((r) => !r.lastmod).length;
console.log(`[sitemap] listo — dist/sitemap-core.xml con ${entries.length} URLs`);
if (undated) {
  console.warn(
    `[sitemap] ${undated} URL(s) sin lastmod: el clon es superficial y no se sabe cuándo cambiaron. ` +
      'En Vercel, la variable VERCEL_DEEP_CLONE=true descarga la historia completa.',
  );
}

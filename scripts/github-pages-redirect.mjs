// Convierte el build en un sitio que solo redirige a www.unicali.app.
//
// unicali.github.io (GitHub Pages) publicaba una copia completa del sitio, que
// competía con www.unicali.app en Google y confundía a los asistentes de IA.
// GitHub Pages no permite redirecciones 301, así que cada página se reemplaza por
// una página mínima con canonical, meta refresh de 0 segundos y location.replace:
// Google trata esa combinación como una redirección permanente.
//
// Uso: node scripts/github-pages-redirect.mjs dist dist-redirect
// Para volver a publicar la copia completa, en el workflow sube ./dist en lugar
// de ./dist-redirect.
import { mkdirSync, readdirSync, statSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';

const ORIGIN = 'https://www.unicali.app';
const [src = 'dist', out = 'dist-redirect'] = process.argv.slice(2);

// Verificación de Search Console de la propiedad https://unicali.github.io/.
// Se copia tal cual para no perder el acceso a esa propiedad.
const KEEP_AS_IS = /^google[0-9a-f]+\.html$/;
// Páginas internas que no se publican como ruta propia.
const SKIP = new Set(['404.html']);
const SKIP_DIRS = new Set(['elements', 'assets']);

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (dir === src && SKIP_DIRS.has(name)) continue;
      files.push(...walk(full));
    } else if (name.endsWith('.html')) {
      files.push(full);
    }
  }
  return files;
}

function routeFor(rel) {
  const parts = rel.split(/[\\/]/);
  const last = parts.pop();
  if (last === 'index.html') return '/' + parts.join('/');
  return '/' + [...parts, last.replace(/\.html$/, '')].join('/');
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function stub(target, { keepPath = false } = {}) {
  const href = escapeAttr(target);
  const js = keepPath
    ? `location.replace(${JSON.stringify(ORIGIN)} + location.pathname + location.search + location.hash);`
    : `location.replace(${JSON.stringify(target)} + location.search + location.hash);`;
  return `<!doctype html>
<html lang="es-PE">
<head>
<meta charset="utf-8">
<title>UniCali se mudó a www.unicali.app</title>
<link rel="canonical" href="${href}">
<meta http-equiv="refresh" content="0; url=${href}">
<script>${js}</script>
</head>
<body>
<p>UniCali está en <a href="${href}">${href}</a>.</p>
</body>
</html>
`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let count = 0;
for (const file of walk(src)) {
  const rel = relative(src, file);
  const name = rel.split(/[\\/]/).pop();
  if (SKIP.has(rel)) continue;
  const dest = join(out, rel);
  mkdirSync(dirname(dest), { recursive: true });
  if (KEEP_AS_IS.test(name) && !rel.includes('/')) {
    copyFileSync(file, dest);
    continue;
  }
  const route = routeFor(rel);
  const target = ORIGIN + encodeURI(route === '/' ? '/' : route);
  writeFileSync(dest, stub(target));
  count += 1;
}

// Cualquier otra ruta (mallas, muro, biblioteca…) llega al 404 de Pages: se manda
// a la misma ruta en www.unicali.app.
writeFileSync(join(out, '404.html'), stub(ORIGIN + '/', { keepPath: true }));
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');

console.log(`[pages-redirect] listo — ${count} páginas redirigen a ${ORIGIN}`);

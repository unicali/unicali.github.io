// Avisa a Bing (y a los demás buscadores de IndexNow: Yandex, Seznam, Naver…)
// de las páginas que cambiaron, en cuanto el despliegue de Vercel está en vivo.
// ChatGPT y Copilot buscan sobre el índice de Bing: cuanto antes lo sepa Bing,
// antes pueden citar la página nueva.
//
// Uso:
//   node scripts/indexnow.mjs --base <sha> --head <sha>   páginas tocadas entre dos commits
//   node scripts/indexnow.mjs --all                        todas las rutas del sitemap
//   node scripts/indexnow.mjs --urls "/a /b https://…"     una lista a mano
//
// La clave es pública por diseño: IndexNow la comprueba leyendo
// https://www.unicali.app/<clave>.txt (public/<clave>.txt). Si se cambia, hay
// que renombrar ese fichero.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SITE_URL = 'https://www.unicali.app';
const HOST = 'www.unicali.app';
const KEY = '21bd0e1c858278db86aaf876701dfa4b';
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const absoluteUrl = (routePath) =>
  routePath.startsWith('http')
    ? routePath
    : SITE_URL + routePath.split('/').map(encodeURIComponent).join('/');

const git = (...a) => execFileSync('git', a, { encoding: 'utf-8' }).trim();

function routesAt(ref) {
  const text = ref
    ? git('show', `${ref}:src/data/routes.json`)
    : readFileSync(new URL('../src/data/routes.json', import.meta.url), 'utf-8');
  return JSON.parse(text).routes.filter((r) => r.sitemap);
}

/** Rutas cuya página cambió entre dos commits, más las rutas nuevas. */
function changedRoutes(base, head) {
  const routes = routesAt(head);
  let changed;
  let before = [];
  try {
    changed = new Set(git('diff', '--name-only', base, head).split('\n').filter(Boolean));
    before = routesAt(base).map((r) => r.path);
  } catch {
    // Primer push o historia reescrita: no hay base fiable.
    return [];
  }
  return routes
    .filter((r) => changed.has(r.source) || !before.includes(r.path))
    .map((r) => r.path);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Espera a que Vercel marque como listo el despliegue de producción del commit. */
async function waitForVercel(sha) {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token || !sha) return false;
  const api = (p) =>
    fetch(`https://api.github.com/repos/${repo}/${p}`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' },
    }).then((r) => (r.ok ? r.json() : []));
  for (let i = 0; i < 40; i++) {
    const deployments = await api(`deployments?sha=${sha}&per_page=20`);
    for (const d of deployments) {
      if (!/production/i.test(d.environment)) continue;
      const statuses = await api(`deployments/${d.id}/statuses?per_page=5`);
      const state = statuses[0]?.state;
      if (state === 'success') return true;
      if (state === 'failure' || state === 'error') {
        console.log(`[indexnow] el despliegue de producción falló (${state}); no aviso a nadie`);
        process.exit(0);
      }
    }
    await sleep(30_000);
  }
  return false;
}

async function keyIsLive() {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(`${KEY_LOCATION}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok && (await res.text()).trim() === KEY) return true;
    } catch {}
    await sleep(30_000);
  }
  return false;
}

let paths;
if (args.includes('--all')) paths = routesAt().map((r) => r.path);
else if (arg('--urls')) paths = arg('--urls').split(/[\s,]+/).filter(Boolean);
else paths = changedRoutes(arg('--base'), arg('--head') ?? 'HEAD');

const urlList = [...new Set(paths.map(absoluteUrl))].filter((u) => u.startsWith(SITE_URL));
if (urlList.length === 0) {
  console.log('[indexnow] ninguna página del sitemap cambió; nada que avisar');
  process.exit(0);
}

if (arg('--head')) {
  const ready = await waitForVercel(arg('--head'));
  if (!ready) {
    console.log('[indexnow] no vi el despliegue de Vercel; espero 5 minutos por si acaso');
    await sleep(300_000);
  }
}

if (!(await keyIsLive())) {
  console.log(`[indexnow] ${KEY_LOCATION} no responde con la clave; no aviso (Bing la rechazaría)`);
  process.exit(1);
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList }),
});
console.log(`[indexnow] ${res.status} ${res.statusText} — ${urlList.length} URL(s):`);
for (const u of urlList) console.log(`  ${u}`);
// 200 = recibido; 202 = recibido, la clave se valida después.
if (res.status !== 200 && res.status !== 202) {
  console.log(await res.text().catch(() => ''));
  process.exit(1);
}

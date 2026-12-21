import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { escapeHtml } from '../src/lib/libraryText.js';
import { PLAY_STORE_URL, SITE_URL } from '../src/lib/wallView.js';

/**
 * Invitación al ranking de tiempo de pantalla: /t/[código] (CAMBIO-0097 de la app).
 *
 * NO es una función propia: la sirve api/ranking-invite.ts (`?kind=screen_time`).
 * El plan Hobby de Vercel admite 12 funciones y esta era la 13.ª: el despliegue
 * del 2026-12-21 compiló y falló al publicar. El prefijo `_` la saca del conteo.
 *
 * Mismo contrato que /r/ (api/ranking-invite.ts): el código es de la COHORTE
 * (universidad o carrera), nunca de quien invita, y no da acceso a nada; en la
 * app cada persona ve el ranking de los suyos. La página solo explica a qué te
 * invitan, con agregados (cuántos ya comparan), y lleva a la app.
 *
 * Quien tiene la app al día NUNCA ve esta página: el App Link /t/ abre la app
 * directamente. Aquí solo llega quien no la tiene o tiene una versión anterior
 * a la que trajo /t/ (su manifiesto no reclama la ruta). Por eso «Abrir en
 * UniCali» cae a Play Store, que muestra «Actualizar» o «Instalar».
 *
 * Siempre desde el CDN (s-maxage + stale-while-revalidate): la ola de
 * invitaciones del 2026-11-30 tumbó la base porque cada vista llegaba a
 * Postgres. Aquí la base se consulta como mucho una vez cada 5 min por código,
 * con un conteo acotado (LIMIT) en get_screen_time_invite_public.
 */

const CODE = /^[1-9A-HJ-NP-Za-km-z]{10}$/;
const ANDROID_PACKAGE = 'com.mantra.unsap';

// Proyecto de la APP: valores públicos por diseño (van en el APK). Ver api/material.ts.
const APP_SUPABASE_URL = process.env.APP_SUPABASE_URL ?? 'https://akxtzpcauoowumglbcdm.supabase.co';
const APP_SUPABASE_KEY =
  process.env.APP_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_gSkc2xjc3eddGvY23OvBrg_glbRRDAW';

interface InviteInfo {
  university: string | null;
  scope: 'university' | 'program';
  program: string | null;
  entered: number;
  quorum: number;
  open: boolean;
}

function playUrl(code: string | null) {
  if (!code) return PLAY_STORE_URL;
  const referrer = `utm_source=unicali&utm_medium=screen_time_invite&utm_campaign=${code}`;
  return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(referrer)}`;
}

/** Abre la app aunque el App Link no esté verificado; si no está, Play. */
function openUrl(code: string | null) {
  const path = code ? `/t/${code}` : '/';
  return (
    `intent://www.unicali.app${path}#Intent;scheme=https;package=${ANDROID_PACKAGE};` +
    `S.browser_fallback_url=${encodeURIComponent(playUrl(code))};end`
  );
}

/** El portal escribe la carrera en MAYÚSCULAS; en una vista previa se lee como spam. */
const SMALL = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'para', 'con', 'a']);
function titleCase(text: string) {
  return text
    .toLocaleLowerCase('es')
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toLocaleUpperCase('es') + w.slice(1)))
    .join(' ');
}

function page(code: string | null, info: InviteInfo | null) {
  const where = info?.program ? titleCase(info.program) : info?.university ?? 'tu universidad';
  const uni = info?.program && info.university ? ` · ${info.university}` : '';
  const title = info ? `Tiempo de pantalla: ${where}${uni}` : 'Ranking de tiempo de pantalla · UniCali';
  const description = '¿Quién usa menos el celular? Se comparan minutos, nunca lo que haces en cada app.';
  const image = `${SITE_URL}/og/tiempo-de-pantalla.png?v=1`;
  const missing = info ? Math.max(info.quorum - info.entered, 0) : null;
  const slots = info
    ? Array.from({ length: info.quorum }, (_, i) =>
        `<span class="slot${i < Math.min(info.entered, info.quorum) ? ' on' : ''}"></span>`,
      ).join('')
    : '';
  // Nunca el umbral («se necesitan 5»): suena a «somos pocos».
  const status = info
    ? info.open
      ? `<p class="status">El ranking ya está activo.</p>`
      : `<div class="meter">${slots}</div><p class="status">${
          missing === 1 ? 'Falta 1 compañero para abrirlo.' : `Faltan ${missing} compañeros para abrirlo.`
        }</p>`
    : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="UniCali">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(`${SITE_URL}/t/${code ?? ''}`)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:secure_url" content="${escapeHtml(image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="¿Quién usa menos el celular?">
  <meta property="og:locale" content="es_PE">
  <meta name="twitter:card" content="summary_large_image">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="noindex, follow">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#8B0000">
  <style>
    :root { color-scheme: light dark; --wine:#8B0000; --ink:#1c1917; --ink2:#57534e; --bg:#f5f5f5; --card:#fff; --line:#e7e5e4; }
    @media (prefers-color-scheme: dark) { :root { --ink:#f2efe7; --ink2:#b9b1a7; --bg:#151311; --card:#1f1b19; --line:#3a3330; } }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--ink); }
    main { max-width: 440px; margin: 0 auto; padding: 32px 20px 40px; }
    .brand { font-weight: 800; color: var(--wine); letter-spacing: -.3px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 22px 20px; margin-top: 18px; }
    h1 { font-size: 22px; line-height: 1.25; margin: 0 0 6px; letter-spacing: -.4px; }
    .sub { color: var(--ink2); margin: 0 0 16px; line-height: 1.45; }
    .meter { display: flex; gap: 6px; margin-top: 4px; }
    .slot { flex: 1; height: 8px; border-radius: 4px; border: 1.5px solid var(--line); }
    .slot.on { background: var(--wine); border-color: var(--wine); }
    .status { font-weight: 700; font-size: 15px; margin: 10px 0 0; }
    ul { padding-left: 18px; color: var(--ink2); line-height: 1.6; margin: 16px 0 0; }
    .btn { display: block; text-align: center; text-decoration: none; font-weight: 700; padding: 14px; border-radius: 12px; margin-top: 12px; }
    .primary { background: var(--wine); color: #fff; }
    .link { color: var(--ink2); font-weight: 600; padding: 10px; }
    .note { font-size: 13px; color: var(--ink2); margin-top: 16px; line-height: 1.45; }
  </style>
</head>
<body>
  <main>
    <div class="brand">UniCali</div>
    <div class="card">
      <h1>${escapeHtml(title)}</h1>
      <p class="sub">${escapeHtml(description)}</p>
      ${status}
      <ul>
        <li>Entras con un <strong>apodo</strong>. Nadie ve tu nombre.</li>
        <li>Solo se comparten minutos por día, nunca qué haces en cada app.</li>
        <li>Para ver el ranking compartes tus datos. Es recíproco.</li>
      </ul>
      <a class="btn primary" href="${escapeHtml(openUrl(code))}">Abrir en UniCali</a>
      <p class="note"><strong>¿Ya tienes UniCali?</strong> Si Play Store te muestra «Actualizar»,
        actualízala y vuelve a tocar el enlace de la invitación. Esta función llega con la versión más reciente.</p>
      <p class="note">Por ahora solo en Android: el iPhone no deja que una app mida el tiempo de pantalla.</p>
    </div>
  </main>
</body>
</html>`;
}

export async function screenTimeInviteHandler(request: VercelRequest, response: VercelResponse) {
  const raw = request.query.code;
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  const code = candidate && CODE.test(candidate) ? candidate : null;

  let info: InviteInfo | null = null;
  if (code) {
    const db = createClient(APP_SUPABASE_URL, APP_SUPABASE_KEY, { auth: { persistSession: false } });
    const { data, error } = await db.rpc('get_screen_time_invite_public', { p_code: code });
    if (!error && data && typeof data === 'object') info = data as InviteInfo;
    // Un fallo de la base no impide invitar: la página genérica sigue llevando a la app.
  }

  response.setHeader('content-type', 'text/html; charset=utf-8');
  response.setHeader('x-robots-tag', 'noindex');
  response.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=86400');
  return response.status(200).send(page(code, info));
}

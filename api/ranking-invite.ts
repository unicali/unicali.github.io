import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { escapeHtml } from '../src/lib/libraryText.js';
import { PLAY_STORE_URL, SITE_URL } from '../src/lib/wallView.js';

/**
 * Invitación al Ranking académico: /r/[código] (CAMBIO-0060 de la app).
 *
 * El código es de la COHORTE (universidad, carrera, año de ingreso), nunca de
 * quien invita, y no da acceso a nada: dentro de la app cada persona ve el
 * ranking de SU cohorte. Esta página solo explica a qué te invitan, con datos
 * agregados (cuántos entraron, cuántos faltan), y lleva a la app:
 *
 *  - con la app instalada: App Link `/r/` (o el intent de respaldo);
 *  - sin la app: Play Store con `referrer`, que la app lee al primer arranque
 *    (Install Referrer) para llevarte al ranking después de registrarte.
 *
 * Página autónoma (sin el shell de React): el SPA no conoce `/r` y la hidratación
 * pintaría un 404 encima. No se indexa: una invitación no es contenido.
 * Datos: `get_ranking_invite_public` del proyecto Supabase de la APP (anónima,
 * solo agregados).
 */

const CODE = /^[1-9A-HJ-NP-Za-km-z]{10}$/;
const ANDROID_PACKAGE = 'com.mantra.unsap';

// Proyecto de la APP: valores públicos por diseño (van en el APK). Ver api/material.ts.
const APP_SUPABASE_URL = process.env.APP_SUPABASE_URL ?? 'https://akxtzpcauoowumglbcdm.supabase.co';
const APP_SUPABASE_KEY =
  process.env.APP_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_gSkc2xjc3eddGvY23OvBrg_glbRRDAW';

interface InviteInfo {
  university: string | null;
  career: string;
  admission_year: number | null;
  entered: number;
  quorum: number;
  open: boolean;
  period: string | null;
}

/** Play Store con el código en el referrer: la app lo lee al primer arranque. */
function playUrl(code: string | null) {
  if (!code) return PLAY_STORE_URL;
  const referrer = `utm_source=unicali&utm_medium=ranking_invite&utm_campaign=${code}`;
  return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(referrer)}`;
}

/** Abre la app aunque el App Link no esté verificado; si no está, Play con referrer. */
function openUrl(code: string | null) {
  const path = code ? `/r/${code}` : '/';
  return (
    `intent://www.unicali.app${path}#Intent;scheme=https;package=${ANDROID_PACKAGE};` +
    `S.browser_fallback_url=${encodeURIComponent(playUrl(code))};end`
  );
}

function page(code: string | null, info: InviteInfo | null) {
  const who = info
    ? info.admission_year
      ? `la base ${info.admission_year} de ${info.career}`
      : info.career
    : 'tu carrera';
  const uni = info?.university ? ` · ${info.university}` : '';
  const missing = info ? Math.max(info.quorum - info.entered, 0) : null;

  const title = info ? `Ranking de ${who}${uni} | UniCali` : 'Ranking académico | UniCali';
  const description = info
    ? info.open
      ? `El ranking de ${who} ya está abierto. Entras con un alias: nadie ve tu nombre ni tus notas.`
      : `${info.entered} de ${info.quorum} compañeros ya entraron; ${missing === 1 ? 'falta 1' : `faltan ${missing}`} para abrirlo. Entras con un alias: nadie ve tu nombre ni tus notas.`
    : 'Compárate con tu promoción usando un alias: nadie ve tu nombre ni tus notas.';

  const slots = info
    ? Array.from({ length: info.quorum }, (_, i) =>
        `<span class="slot${i < Math.min(info.entered, info.quorum) ? ' on' : ''}"></span>`,
      ).join('')
    : '';

  const status = info
    ? info.open
      ? `<p class="status">El ranking ya está abierto · ${info.entered} compañeros dentro</p>`
      : `<div class="meter">${slots}</div><p class="status">${info.entered} de ${info.quorum} · ${
          missing === 1 ? 'falta 1 compañero' : `faltan ${missing} compañeros`
        } para abrirlo</p>`
    : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="noindex, follow">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(`${SITE_URL}/r/${code ?? ''}`)}">
  <meta property="og:site_name" content="UniCali">
  <meta property="og:locale" content="es_PE">
  <meta property="og:image" content="${SITE_URL}/og-image.png">
  <meta name="twitter:card" content="summary">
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
    .status { font-weight: 700; font-size: 14px; margin: 10px 0 0; }
    ul { padding-left: 18px; color: var(--ink2); line-height: 1.6; margin: 16px 0 0; }
    .btn { display: block; text-align: center; text-decoration: none; font-weight: 700; padding: 14px; border-radius: 12px; margin-top: 12px; }
    .primary { background: var(--wine); color: #fff; }
    .secondary { border: 1px solid var(--line); color: var(--ink); }
    .note { font-size: 13px; color: var(--ink2); margin-top: 16px; line-height: 1.45; }
  </style>
</head>
<body>
  <main>
    <div class="brand">UniCali</div>
    <div class="card">
      <h1>Te invitaron al ranking de ${escapeHtml(who)}</h1>
      <p class="sub">Compárate con tu promoción con las notas de este semestre${escapeHtml(uni)}.</p>
      ${status}
      <ul>
        <li>Entras con un <strong>alias</strong>: nadie ve tu nombre ni tus notas.</li>
        <li>Solo cuentan compañeros con sus notas al día: la comparación es justa.</li>
        <li>Toma unos 2 minutos.</li>
      </ul>
      <a class="btn primary" href="${escapeHtml(openUrl(code))}">Abrir en UniCali</a>
      <a class="btn secondary" href="${escapeHtml(playUrl(code))}" rel="noopener">Descargar UniCali</a>
      <p class="note">¿Eres de otra base o carrera? No pasa nada: al entrar verás el ranking de la tuya.</p>
    </div>
  </main>
</body>
</html>`;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const raw = request.query.code;
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  const code = candidate && CODE.test(candidate) ? candidate : null;

  let info: InviteInfo | null = null;
  if (code) {
    const db = createClient(APP_SUPABASE_URL, APP_SUPABASE_KEY, { auth: { persistSession: false } });
    const { data, error } = await db.rpc('get_ranking_invite_public', { p_code: code });
    if (!error && data && typeof data === 'object') info = data as InviteInfo;
    // Un fallo de la base no impide invitar: la página genérica sigue llevando a la app.
  }

  response.setHeader('content-type', 'text/html; charset=utf-8');
  response.setHeader('x-robots-tag', 'noindex');
  // El progreso puede ir ≤ 5 min atrasado; a cambio se sirve del CDN.
  response.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=900');
  return response.status(200).send(page(code, info));
}

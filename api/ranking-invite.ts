import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { escapeHtml } from '../src/lib/libraryText.js';
import { PLAY_STORE_URL, SITE_URL } from '../src/lib/wallView.js';
import { screenTimeInviteHandler } from './_screen-time-invite.js';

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

/**
 * El ranking en la web (SPEC-0009). Sin sesión, /ranking lleva a /ingresar y
 * vuelve con el contexto de la invitación.
 */
function webUrl(code: string | null) {
  return code ? `/ranking?invite=${code}` : '/ranking';
}

/** Imagen de la vista previa: estática por estado, servida del CDN al instante. */
function ogImage(info: InviteInfo | null) {
  if (!info) return { url: `${SITE_URL}/og/ranking-faltan-5.png?v=1`, alt: 'Ranking académico de UniCali' };
  if (info.open) return { url: `${SITE_URL}/og/ranking-activo.png?v=1`, alt: 'Ranking activo' };
  const missing = Math.max(info.quorum - info.entered, 1);
  // Las imágenes existen para un quórum de 5; con otro, la genérica de «faltan».
  const n = info.quorum === 5 ? Math.min(missing, 5) : 5;
  return {
    url: `${SITE_URL}/og/ranking-faltan-${n}.png?v=1`,
    alt: missing === 1 ? 'Falta 1 compañero para activarlo' : `Faltan ${missing} compañeros para activarlo`,
  };
}

/**
 * Vista previa de WhatsApp: cada pieza dice algo distinto, sin repetir.
 *  - título: qué y dónde («Ranking de Enfermería · UNSA»);
 *  - descripción: la pregunta y la tranquilidad del alias;
 *  - imagen: cuánto falta (o «activo»), con el medidor.
 * Nunca el umbral («se necesitan 5»): decirlo suena a «somos pocos».
 */
/**
 * El portal escribe la carrera en MAYÚSCULAS («INGENIERÍA DE SISTEMAS»); en una
 * vista previa eso se lee como un mensaje automático. Formato de título en
 * español: conectores en minúscula salvo al inicio.
 */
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
  const career = info?.career ? titleCase(info.career) : 'tu carrera';
  const uni = info?.university ? ` · ${info.university}` : '';
  const title = info ? `Ranking de ${career}${uni}` : 'Ranking académico · UniCali';
  // Breve: qué haces (comparar tu promedio), con quién (tu promoción) y la
  // tranquilidad (anónimo). La carrera ya va en el título y lo que falta en la imagen.
  const description = info?.admission_year
    ? `Compara tu promedio con tu promoción ${info.admission_year}, de forma anónima.`
    : 'Compara tu promedio con tu promoción, de forma anónima.';
  const question = description;
  const image = ogImage(info);
  const missing = info ? Math.max(info.quorum - info.entered, 0) : null;

  const slots = info
    ? Array.from({ length: info.quorum }, (_, i) =>
        `<span class="slot${i < Math.min(info.entered, info.quorum) ? ' on' : ''}"></span>`,
      ).join('')
    : '';
  const status = info
    ? info.open
      ? `<p class="status">¡El ranking ya está activo!</p>`
      : `<div class="meter">${slots}</div><p class="status">${
          missing === 1 ? '¡Nos falta 1 compañero para activarlo!' : `¡Nos faltan ${missing} compañeros para activarlo!`
        }</p>`
    : '';
  const ingreso = info?.admission_year ? `<span class="chip">Ingreso ${info.admission_year}</span>` : '';

  // Las etiquetas Open Graph van PRIMERO en <head>: los rastreadores leen los
  // primeros KB. Tamaño y tipo declarados: WhatsApp no necesita descargar la
  // imagen para maquetar la tarjeta.
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="UniCali">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(`${SITE_URL}/r/${code ?? ''}`)}">
  <meta property="og:image" content="${escapeHtml(image.url)}">
  <meta property="og:image:secure_url" content="${escapeHtml(image.url)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(image.alt)}">
  <meta property="og:locale" content="es_PE">
  <meta name="twitter:card" content="summary_large_image">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="noindex, follow">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#8B0000">
  <style>
    :root { color-scheme: light dark; --wine:#8B0000; --gold:#F2C14E; --ink:#1c1917; --ink2:#57534e; --bg:#f5f5f5; --card:#fff; --line:#e7e5e4; }
    @media (prefers-color-scheme: dark) { :root { --ink:#f2efe7; --ink2:#b9b1a7; --bg:#151311; --card:#1f1b19; --line:#3a3330; } }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background:var(--bg); color:var(--ink); }
    main { max-width: 440px; margin: 0 auto; padding: 32px 20px 40px; }
    .brand { font-weight: 800; color: var(--wine); letter-spacing: -.3px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 22px 20px; margin-top: 18px; }
    .chip { display:inline-block; font-size: 13px; font-weight: 700; color: var(--wine); background: rgba(139,0,0,.08); border-radius: 999px; padding: 4px 10px; margin-bottom: 10px; }
    @media (prefers-color-scheme: dark) { .chip { color: #ff8a9a; background: rgba(255,77,106,.12); } }
    h1 { font-size: 22px; line-height: 1.25; margin: 0 0 6px; letter-spacing: -.4px; }
    .sub { color: var(--ink2); margin: 0 0 16px; line-height: 1.45; }
    .meter { display: flex; gap: 6px; margin-top: 4px; }
    .slot { flex: 1; height: 8px; border-radius: 4px; border: 1.5px solid var(--line); }
    .slot.on { background: var(--wine); border-color: var(--wine); }
    .status { font-weight: 700; font-size: 15px; margin: 10px 0 0; }
    ul { padding-left: 18px; color: var(--ink2); line-height: 1.6; margin: 16px 0 0; }
    .btn { display: block; text-align: center; text-decoration: none; font-weight: 700; padding: 14px; border-radius: 12px; margin-top: 12px; }
    .primary { background: var(--wine); color: #fff; }
    .secondary { border: 1px solid var(--line); color: var(--ink); }
    .link { color: var(--ink2); font-weight: 600; padding: 10px; }
    .note { font-size: 13px; color: var(--ink2); margin-top: 16px; line-height: 1.45; }
  </style>
</head>
<body>
  <main>
    <div class="brand">UniCali</div>
    <div class="card">
      ${ingreso}
      <h1>${escapeHtml(title)}</h1>
      <p class="sub">${escapeHtml(question)}</p>
      ${status}
      <ul>
        <li>Entras con un <strong>alias</strong>: nadie ve tu nombre ni tus notas.</li>
        <li>Solo cuentan compañeros con sus notas al día: la comparación es justa.</li>
        <li>Toma unos 2 minutos.</li>
      </ul>
      <a class="btn primary" id="open-app" href="${escapeHtml(openUrl(code))}">Abrir en la app</a>
      <a class="btn secondary" id="open-web" href="${escapeHtml(webUrl(code))}">Ver en la web</a>
      <a class="btn link" href="${escapeHtml(playUrl(code))}" rel="noopener">Descargar UniCali</a>
      <p class="note">¿Ingresaste otro año o estudias otra carrera? No pasa nada: al entrar verás el ranking de los tuyos.</p>
    </div>
  </main>
  <script src="/r-session.js" defer></script>
</body>
</html>`;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  // /t/<código> (tiempo de pantalla) comparte función con /r/: tope de 12 funciones del plan Hobby.
  if (request.query.kind === 'screen_time') return screenTimeInviteHandler(request, response);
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
  // Del CDN siempre: el progreso puede ir ≤ 5 min atrasado y, vencido, se sirve
  // el anterior mientras se renueva (la vista previa nunca espera a la base).
  response.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=86400');
  return response.status(200).send(page(code, info));
}

import type { VercelResponse } from '@vercel/node';
import shell from '../_shell.json' with { type: 'json' };
import { escapeHtml, escapeJson } from '../../src/lib/libraryText.js';

/**
 * Render compartido de las páginas que sirve una función (api/*).
 *
 * Antes cada función copiaba este patrón (quitar <title>, inyectar head,
 * sustituir #root, incrustar el JSON para el SPA), con su propio escapeHtml.
 * Vercel no convierte en función lo que empieza por `_`, así que esta carpeta
 * es solo código compartido.
 */

export interface PageHead {
  title: string;
  description: string;
  robots: string;
  canonical: string | null;
  jsonLd?: unknown;
  ogImage?: string;
}

const SITE_URL = 'https://www.unicali.app';

export function buildHeadTags(head: PageHead): string {
  const t = escapeHtml(head.title);
  const d = escapeHtml(head.description);
  const tags = [
    `<title data-prerendered="true">${t}</title>`,
    `<meta name="description" content="${d}" data-prerendered="true">`,
    `<meta name="robots" content="${escapeHtml(head.robots)}" data-prerendered="true">`,
  ];
  if (head.canonical) {
    const c = escapeHtml(head.canonical);
    tags.push(
      `<link rel="canonical" href="${c}" data-prerendered="true">`,
      `<meta property="og:title" content="${t}" data-prerendered="true">`,
      `<meta property="og:description" content="${d}" data-prerendered="true">`,
      `<meta property="og:url" content="${c}" data-prerendered="true">`,
      `<meta property="og:type" content="website" data-prerendered="true">`,
      `<meta property="og:site_name" content="UniCali" data-prerendered="true">`,
      `<meta property="og:locale" content="es_PE" data-prerendered="true">`,
      `<meta property="og:image" content="${escapeHtml(head.ogImage ?? `${SITE_URL}/og-image.png`)}" data-prerendered="true">`,
      `<meta name="twitter:card" content="summary_large_image" data-prerendered="true">`,
    );
  }
  if (head.jsonLd) {
    tags.push(`<script type="application/ld+json" data-prerendered="true">${escapeJson(head.jsonLd)}</script>`);
  }
  return tags.join('\n    ');
}

export type CachePolicy = 'page' | 'short' | 'error';

const CACHE: Record<CachePolicy, string> = {
  // Datos oficiales que cambian por semestre: un día en el CDN y una semana sirviendo
  // la copia vieja mientras se revalida. Publicar no exige redesplegar.
  page: 'public, s-maxage=86400, stale-while-revalidate=604800',
  short: 'public, s-maxage=1800, stale-while-revalidate=86400',
  // 404/503: poco tiempo, para que un corte de la base no quede cacheado un día.
  error: 'public, s-maxage=300',
};

/**
 * Envía el shell del SPA con head + cuerpo del servidor + datos incrustados.
 * `dataId` es el id del <script type="application/json"> que lee el SPA.
 */
export function sendPage(
  response: VercelResponse,
  opts: { head: PageHead; body: string; data: unknown; dataId: string; status: number; cache: CachePolicy },
) {
  let html = shell.html;
  html = html.replace(/<title>[\s\S]*?<\/title>\s*/, '');
  html = html.replace('</head>', `  ${buildHeadTags(opts.head)}\n  </head>`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${opts.body}</div>\n` +
      `<script type="application/json" id="${opts.dataId}">${escapeJson(opts.data)}</script>`,
  );
  response.setHeader('content-type', 'text/html; charset=utf-8');
  response.setHeader('cache-control', CACHE[opts.cache]);
  if (opts.status !== 200) response.setHeader('x-robots-tag', 'noindex');
  return response.status(opts.status).send(html);
}

export { escapeHtml, escapeJson };

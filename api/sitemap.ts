import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { documentEditions } from './_lib/curriculumDocuments.js';
import { mallaImagePath } from '../src/lib/mallaImage.js';

/**
 * Sitemap servido desde la base, no desde el build.
 *
 * /sitemap.xml es un índice; cada trozo lo sirve esta función (`?chunk=`):
 *   - sitemap-core.xml            fichero estático del build (rutas fijas)
 *   - sitemap-calculadora[-N].xml  seo_pages publicadas (Supabase de ESTA web)
 *   - sitemap-malla.xml            mallas indexables (CAMBIO-0060, Supabase de la APP)
 *   - sitemap-biblioteca.xml       hubs indexables de la Biblioteca (Supabase de la APP)
 *   - sitemap-materiales[-N].xml   fichas /d/<id> de materiales activos (Supabase de la APP)
 *   - sitemap-muro.xml             hubs indexables del Muro (Supabase de la APP)
 *   - sitemap-posts-AAAA-MM[-N].xml publicaciones indexables del Muro, por mes de
 *     creación y en porciones de ≤ 5.000. Los meses pasados son estables (solo pierden
 *     filas al borrar) y cada porción lleva su lastmod = público más reciente
 *     (identidad revelada, video purgado). Sin techo: 50.000 porciones × 5.000.
 *
 * Publicar o retirar una página se refleja sin redesplegar. Troceado a 5.000 URLs
 * (el estándar permite 50.000; trozos pequeños = respuestas rápidas y baratas).
 *
 * Solo se lista lo que la base marca indexable: la misma bandera que decide el
 * `robots` de cada página. Un sitemap que lista URLs con noindex es un error en
 * Search Console y gasta presupuesto de rastreo.
 */

const SITE_URL = 'https://www.unicali.app';
const CHUNK_SIZE = 5000;

const WEB_SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const WEB_SUPABASE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Proyecto de la APP: valores públicos por diseño (ver api/material.ts).
const APP_SUPABASE_URL =
  process.env.APP_SUPABASE_URL ?? 'https://akxtzpcauoowumglbcdm.supabase.co';
const APP_SUPABASE_KEY =
  process.env.APP_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_gSkc2xjc3eddGvY23OvBrg_glbRRDAW';

const CHUNK = /^(core|calculadora|biblioteca|malla|materiales)(?:-([1-9][0-9]{0,3}))?$/;
const POSTS_CHUNK = /^posts-(20[0-9]{2}-(?:0[1-9]|1[0-2]))(?:-([1-9][0-9]{0,2}))?$/;

const xmlHeaders = {
  'content-type': 'application/xml; charset=utf-8',
  'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

/** Los caracteres no ASCII van percent-encoded, por segmento. */
const absoluteUrl = (routePath: string) =>
  SITE_URL + routePath.split('/').map(encodeURIComponent).join('/');

const xmlEscape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function indexXml(chunks: Array<{ loc: string; lastmod?: string }>) {
  const body = chunks
    .map(
      (chunk) =>
        `  <sitemap>\n    <loc>${xmlEscape(chunk.loc)}</loc>` +
        (chunk.lastmod ? `\n    <lastmod>${chunk.lastmod}</lastmod>` : '') +
        `\n  </sitemap>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

// Sin changefreq ni priority: Google los ignora; solo lee <loc> y un <lastmod> fiable.
// `image`: imagen propia de la página (extensión de Google para imágenes).
function urlsetXml(urls: Array<{ path: string; lastmod?: string; image?: string }>) {
  const body = urls
    .map(
      (url) =>
        `  <url>\n    <loc>${xmlEscape(absoluteUrl(url.path))}</loc>` +
        (url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : '') +
        (url.image ? `\n    <image:image>\n      <image:loc>${xmlEscape(absoluteUrl(url.image))}</image:loc>\n    </image:image>` : '') +
        `\n  </url>`,
    )
    .join('\n');
  const imageNs = urls.some((u) => u.image) ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>\n${body}\n</urlset>\n`;
}

class SitemapFailure extends Error {}

const maxDate = (dates: Array<string | undefined>) =>
  dates.reduce<string>((max, d) => (d && d > max ? d : max), '') || undefined;

async function calculatorPages() {
  if (!WEB_SUPABASE_URL || !WEB_SUPABASE_KEY) throw new SitemapFailure('web');
  const db = createClient(WEB_SUPABASE_URL, WEB_SUPABASE_KEY, { auth: { persistSession: false } });
  // RLS ya limita a status = 'published'; el filtro deja explícita la intención.
  const { data, error } = await db
    .from('seo_pages')
    .select('path, updated_at')
    .eq('status', 'published')
    .order('path');
  if (error) throw new SitemapFailure('seo_pages');
  return (data ?? []).map((page) => ({
    path: page.path as string,
    lastmod: String(page.updated_at).slice(0, 10),
  }));
}

const appDb = () => createClient(APP_SUPABASE_URL, APP_SUPABASE_KEY, { auth: { persistSession: false } });

interface HubRow {
  hub_kind: 'program' | 'course';
  university_slug: string;
  program_slug: string;
  course_slug: string | null;
  lastmod: string;
}

async function libraryHubs() {
  const { data, error } = await appDb().rpc('list_public_library_hubs');
  if (error) throw new SitemapFailure('hubs');
  const rows = (data as HubRow[] | null) ?? [];
  const urls = rows.map((r) => ({
    path:
      `/biblioteca/${r.university_slug}/${r.program_slug}` +
      (r.hub_kind === 'course' && r.course_slug ? `/${r.course_slug}` : ''),
    lastmod: r.lastmod,
  }));
  // El hub de universidad existe si alguna de sus escuelas es indexable.
  for (const uni of new Set(rows.map((r) => r.university_slug))) {
    urls.unshift({
      path: `/biblioteca/${uni}`,
      lastmod: maxDate(rows.filter((r) => r.university_slug === uni).map((r) => r.lastmod)) ?? '',
    });
  }
  return urls;
}

interface MallaRow {
  university_slug: string;
  program_slug: string;
  plan_year: number;
  is_current: boolean;
  lastmod: string;
}

// Solo lo que la base marca indexable: vigentes + versiones que difieren del
// vigente. Las casi iguales no se listan (llevan canonical al vigente).
async function mallaPages() {
  const db = appDb();
  const [{ data,error }, editions] = await Promise.all([db.rpc('list_public_curriculum_sitemap'),documentEditions(db)]);
  if (error) throw new SitemapFailure('malla');
  const rows = (data as MallaRow[] | null) ?? [];
  const urls: Array<{ path: string; lastmod: string; image?: string }> = rows.map((r) => ({
    path: `/malla/${r.university_slug}/${r.program_slug}${r.is_current ? '' : `/plan-${r.plan_year}`}`,
    lastmod: String(r.lastmod).slice(0, 10),
    image: mallaImagePath(r.university_slug, r.program_slug, r.plan_year, !r.is_current),
  }));
  for (const uni of new Set(rows.map((r) => r.university_slug))) {
    urls.unshift({
      path: `/malla/${uni}`,
      lastmod: maxDate(rows.filter((r) => r.university_slug === uni).map((r) => String(r.lastmod).slice(0, 10))) ?? '',
    });
  }
  for (const row of editions) {
    const base = '/malla/'+row.university_slug;
    const lastmod = row.updated_at.slice(0,10);
    const hub = urls.find(item => item.path === base);
    if (!hub) urls.push({path:base,lastmod});
    else if (hub.lastmod < lastmod) hub.lastmod = lastmod;
    const path = base+'/'+row.program_slug+'/plan-'+row.plan_year;
    if (!urls.some(item => item.path === path)) {
      urls.push({path,lastmod,image:mallaImagePath(row.university_slug,row.program_slug,row.plan_year,true)});
    }
  }
  if (urls.length) urls.unshift({ path: '/malla', lastmod: maxDate(urls.map((u) => u.lastmod)) ?? '' });
  return urls;
}

async function materialCount(): Promise<number> {
  const { data, error } = await appDb().rpc('count_public_materials');
  if (error) throw new SitemapFailure('count');
  return Number(data ?? 0);
}

async function materialPage(index: number) {
  const { data, error } = await appDb().rpc('list_public_material_sitemap', {
    p_offset: (index - 1) * CHUNK_SIZE,
    p_limit: CHUNK_SIZE,
  });
  if (error) throw new SitemapFailure('materials');
  return ((data as Array<{ public_id: string; slug: string | null; lastmod: string }> | null) ?? []).map(
    (r) => ({ path: `/d/${r.public_id}${r.slug ? `/${r.slug}` : ''}`, lastmod: r.lastmod }),
  );
}

interface WallHubRow {
  community_kind: 'university' | 'program';
  university_slug: string;
  community_slug: string | null;
  lastmod: string;
  hub_indexable: boolean;
}

async function wallHubs() {
  const { data, error } = await appDb().rpc('list_public_wall_hubs');
  if (error) throw new SitemapFailure('wall_hubs');
  const rows = (data as WallHubRow[] | null) ?? [];
  // El índice /muro solo existe con DOS o más universidades; con una hay un
  // 308 a /muro/<slug>, y listar un redirect en el sitemap es pedirle a Google
  // que rastree una página que no es canónica.
  const universidades = rows.filter((h) => h.community_kind === 'university');
  const indice =
    universidades.length > 1
      ? [{ path: '/muro', lastmod: maxDate(universidades.map((h) => String(h.lastmod).slice(0, 10))) }]
      : [];
  return [
    ...indice,
    ...rows
    .filter((h) => h.hub_indexable)
    .map((h) => ({
      path: h.community_kind === 'university'
        ? `/muro/${h.university_slug}`
        : `/muro/${h.university_slug}/${h.community_slug}`,
      lastmod: String(h.lastmod).slice(0, 10),
    })),
  ];
}

interface PostMonthRow {
  month: string;
  slices: number;
  lastmod: string;
}

async function postMonths() {
  const { data, error } = await appDb().rpc('list_public_post_sitemap_months');
  if (error) throw new SitemapFailure('post_months');
  return (data as PostMonthRow[] | null) ?? [];
}

async function postSlice(month: string, slice: number) {
  const { data, error } = await appDb().rpc('list_public_post_sitemap', { p_month: month, p_slice: slice });
  if (error) throw new SitemapFailure('posts');
  return ((data as Array<{ public_id: string; lastmod: string }> | null) ?? []).map((r) => ({
    path: `/p/${r.public_id}`,
    lastmod: String(r.lastmod).slice(0, 10),
  }));
}

const chunkLoc = (name: string, index: number) =>
  `${SITE_URL}/sitemap-${name}${index > 1 ? `-${index}` : ''}.xml`;

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const rawChunk = request.query.chunk;
  const chunk = Array.isArray(rawChunk) ? rawChunk[0] : rawChunk;

  const send = (body: string) => {
    for (const [name, value] of Object.entries(xmlHeaders)) response.setHeader(name, value);
    return response.status(200).send(body);
  };

  try {
    if (chunk) {
      const postsMatch = POSTS_CHUNK.exec(chunk);
      if (postsMatch) {
        const urls = await postSlice(postsMatch[1], postsMatch[2] ? Number(postsMatch[2]) : 1);
        return urls.length ? send(urlsetXml(urls)) : response.status(404).send('Not found');
      }
      if (chunk === 'muro') {
        const urls = await wallHubs();
        return urls.length ? send(urlsetXml(urls)) : response.status(404).send('Not found');
      }
      const match = CHUNK.exec(chunk);
      // 'core' es un fichero estático: si llega aquí, es que no existe.
      if (!match || match[1] === 'core') return response.status(404).send('Not found');
      const [, name, rawIndex] = match;
      const index = rawIndex ? Number(rawIndex) : 1;

      if (name === 'calculadora') {
        const slice = (await calculatorPages()).slice((index - 1) * CHUNK_SIZE, index * CHUNK_SIZE);
        return slice.length ? send(urlsetXml(slice)) : response.status(404).send('Not found');
      }
      if (name === 'malla') {
        if (index > 1) return response.status(404).send('Not found');
        const urls = await mallaPages();
        return urls.length ? send(urlsetXml(urls)) : response.status(404).send('Not found');
      }
      if (name === 'biblioteca') {
        if (index > 1) return response.status(404).send('Not found');
        return send(urlsetXml(await libraryHubs()));
      }
      const urls = await materialPage(index);
      return urls.length ? send(urlsetXml(urls)) : response.status(404).send('Not found');
    }

    const [calculator, hubs, materials, wall, months, malla] = await Promise.all([
      calculatorPages(),
      libraryHubs(),
      materialCount(),
      wallHubs(),
      postMonths(),
      // Las mallas son un trozo más: si fallan, el índice sigue sirviendo el resto.
      mallaPages().catch(() => [] as Array<{ path: string; lastmod: string }>),
    ]);
    const calcChunks = Math.max(1, Math.ceil(calculator.length / CHUNK_SIZE));
    const materialChunks = Math.ceil(materials / CHUNK_SIZE);
    const calcLatest = maxDate(calculator.map((p) => p.lastmod));
    const hubsLatest = maxDate(hubs.map((h) => h.lastmod));

    return send(
      indexXml([
        { loc: `${SITE_URL}/sitemap-core.xml` },
        ...Array.from({ length: calcChunks }, (_, i) => ({ loc: chunkLoc('calculadora', i + 1), lastmod: calcLatest })),
        ...(malla.length ? [{ loc: chunkLoc('malla', 1), lastmod: maxDate(malla.map((m) => m.lastmod)) }] : []),
        ...(hubs.length ? [{ loc: chunkLoc('biblioteca', 1), lastmod: hubsLatest }] : []),
        // Sin lastmod por trozo de materiales: saberlo exigiría leer el trozo entero.
        ...Array.from({ length: materialChunks }, (_, i) => ({ loc: chunkLoc('materiales', i + 1) })),
        ...(wall.length ? [{ loc: chunkLoc('muro', 1), lastmod: maxDate(wall.map((w) => w.lastmod)) }] : []),
        ...months.flatMap((m) =>
          Array.from({ length: Math.max(1, Number(m.slices)) }, (_, i) => ({
            loc: chunkLoc(`posts-${m.month}`, i + 1),
            lastmod: String(m.lastmod).slice(0, 10),
          })),
        ),
      ]),
    );
  } catch (error) {
    if (error instanceof SitemapFailure) {
      // Nunca el mensaje de la base hacia fuera. 503: Googlebot reintenta luego.
      response.setHeader('retry-after', '300');
      return response.status(503).send('Sitemap no disponible temporalmente');
    }
    throw error;
  }
}

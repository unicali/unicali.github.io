import type { VercelRequest, VercelResponse } from '@vercel/node';
import { UNIVERSITY_LOGO_DOMAINS } from '../src/data/universityLogos.js';

/**
 * /logos/<slug>.png → logo de la universidad, desde nuestro dominio.
 *
 * Se pide a logo.dev desde el SERVIDOR con la clave publicable (pública por
 * diseño: logo.dev la documenta como "safe in client code"; la secreta no se usa
 * ni existe aquí). El CDN de Vercel lo guarda 30 días: logo.dev recibe una
 * petición por logo y por mes, no una por visita, y el navegador del estudiante
 * nunca habla con un tercero.
 *
 * Lista blanca: solo los slugs de src/data/universityLogos.ts. Cualquier otra
 * cosa es 404; la función no acepta dominios, así que no es un proxy abierto.
 */
const LOGO_DEV_KEY = process.env.LOGO_DEV_PUBLISHABLE_KEY ?? 'pk_LjLEWWNdSMWzYPAxVSVI6A';

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const raw = Array.isArray(request.query.file) ? request.query.file[0] : request.query.file;
  const slug = /^([a-z0-9-]{2,40})\.png$/.exec(raw ?? '')?.[1];
  const domain = slug && Object.prototype.hasOwnProperty.call(UNIVERSITY_LOGO_DOMAINS, slug)
    ? UNIVERSITY_LOGO_DOMAINS[slug]
    : null;

  if (!domain) {
    response.setHeader('cache-control', 'public, s-maxage=3600');
    return response.status(404).send('Not found');
  }

  const url = `https://img.logo.dev/${domain}?token=${encodeURIComponent(LOGO_DEV_KEY)}` +
    '&size=128&format=png&retina=true&fallback=404';
  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const type = upstream.headers.get('content-type') ?? '';
    if (!upstream.ok || !type.startsWith('image/')) {
      // Sin logo o fallo de logo.dev: la interfaz cae al monograma. Caché corta
      // para reintentar pronto sin martillear al proveedor.
      response.setHeader('cache-control', 'public, s-maxage=600');
      return response.status(404).send('Not found');
    }
    const body = Buffer.from(await upstream.arrayBuffer());
    response.setHeader('content-type', 'image/png');
    response.setHeader('cache-control', 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=2592000');
    response.setHeader('x-content-type-options', 'nosniff');
    return response.status(200).send(body);
  } catch {
    response.setHeader('cache-control', 'public, s-maxage=300');
    return response.status(502).send('Upstream error');
  }
}

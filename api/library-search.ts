import type { VercelRequest, VercelResponse } from '@vercel/node';
import { appDb, one, rpc, RpcFailure, SLUG } from './_lib/appDb.js';
import {
  cleanLibraryQuery, LIBRARY_SEARCH_MIN, toLibraryHits, type LibrarySearchRow,
} from '../src/usecases/SearchLibrary.js';

/**
 * GET /api/library-search?uni=unsa&q=… → materiales públicos (JSON).
 * Sin `q`: lo más descargado. Con o sin cuenta (decisión 2026-11-29).
 *
 * La seguridad real está en la RPC (CAMBIO-0069: misma vista que los hubs
 * públicos, lista blanca, comodines escapados, tope 30). Aquí se valida y se
 * cachea en el CDN: las búsquedas repetidas no llegan a la base.
 */
export default async function handler(request: VercelRequest, response: VercelResponse) {
  response.setHeader('content-type', 'application/json; charset=utf-8');
  response.setHeader('x-content-type-options', 'nosniff');
  if (request.method && request.method !== 'GET') {
    response.setHeader('allow', 'GET');
    return response.status(405).send('{"error":"METHOD_NOT_ALLOWED"}');
  }
  const uni = one(request.query.uni) ?? '';
  const raw = one(request.query.q) ?? '';
  if (!SLUG.test(uni) || uni.length > 40) return response.status(400).send('{"error":"BAD_UNIVERSITY"}');
  if (raw.length > 120) return response.status(400).send('{"error":"QUERY_TOO_LONG"}');
  const q = cleanLibraryQuery(raw);
  if (q.length > 0 && q.length < LIBRARY_SEARCH_MIN) {
    response.setHeader('cache-control', 'public, s-maxage=86400');
    return response.status(200).send(JSON.stringify({ q, results: [] }));
  }
  try {
    const rows = await rpc<LibrarySearchRow[]>(appDb(), 'search_public_materials', {
      p_university_slug: uni, p_query: q, p_limit: q ? 24 : 8,
    });
    response.setHeader('cache-control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400');
    return response.status(200).send(JSON.stringify({ q, results: toLibraryHits(rows ?? []) }));
  } catch (error) {
    if (error instanceof RpcFailure) {
      response.setHeader('cache-control', 'no-store');
      response.setHeader('retry-after', '60');
      return response.status(503).send('{"error":"UNAVAILABLE"}');
    }
    throw error;
  }
}

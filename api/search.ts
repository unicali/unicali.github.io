import type { VercelRequest, VercelResponse } from '@vercel/node';
import { appDb, one, rpc, RpcFailure } from './_lib/appDb.js';
import { cleanQuery, SEARCH_MIN, toSearchResults, type SearchRow } from '../src/usecases/SearchCurriculum.js';

/**
 * GET /api/search?q=… → resultados del buscador de mallas (JSON).
 *
 * Vive en el servidor por la misma razón que /status: la clave del proyecto de
 * la app no viaja en el bundle del navegador. La seguridad real está en la RPC
 * (CAMBIO-0061: lista blanca, comodines escapados, tope de 30, palanca); aquí
 * solo se valida y se cachea. Cada consulta distinta es una entrada del CDN, así
 * que las búsquedas repetidas ("calculo", "derecho") no llegan a la base.
 * /api/ está en Disallow de robots.txt: esto no se indexa.
 */
export default async function handler(request: VercelRequest, response: VercelResponse) {
  response.setHeader('content-type', 'application/json; charset=utf-8');
  response.setHeader('x-content-type-options', 'nosniff');
  if (request.method && request.method !== 'GET') {
    response.setHeader('allow', 'GET');
    return response.status(405).send('{"error":"METHOD_NOT_ALLOWED"}');
  }
  const raw = one(request.query.q) ?? '';
  if (raw.length > 120) return response.status(400).send('{"error":"QUERY_TOO_LONG"}');
  const q = cleanQuery(raw);
  if (q.length < SEARCH_MIN) {
    response.setHeader('cache-control', 'public, s-maxage=86400');
    return response.status(200).send('{"q":"","results":[]}');
  }
  try {
    const rows = await rpc<SearchRow[]>(appDb(), 'search_public_curriculum', { p_q: q, p_limit: 24 });
    response.setHeader('cache-control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
    return response.status(200).send(JSON.stringify({ q, results: toSearchResults(rows ?? []) }));
  } catch (error) {
    if (error instanceof RpcFailure) {
      response.setHeader('cache-control', 'no-store');
      response.setHeader('retry-after', '60');
      return response.status(503).send('{"error":"UNAVAILABLE"}');
    }
    throw error;
  }
}

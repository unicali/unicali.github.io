import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente del proyecto Supabase de la APP (akxtzpcauoowumglbcdm), donde viven
 * las mallas, la biblioteca y los avisos. Solo la clave PUBLICABLE: lo que
 * protege los datos son las RPCs de lista blanca y RLS. La service role key no
 * existe en este runtime (constitución §4: una credencial por propósito).
 */
const APP_SUPABASE_URL = process.env.APP_SUPABASE_URL ?? 'https://akxtzpcauoowumglbcdm.supabase.co';
const APP_SUPABASE_KEY =
  process.env.APP_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_gSkc2xjc3eddGvY23OvBrg_glbRRDAW';

export const appDb = (): SupabaseClient =>
  createClient(APP_SUPABASE_URL, APP_SUPABASE_KEY, { auth: { persistSession: false } });

/** Un fallo de la base NO es "no existe": se responde 503, nunca 404, para que
 *  Google no desindexe páginas buenas por un corte de minutos. */
export class RpcFailure extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function rpc<T>(db: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new RpcFailure(error.code ?? 'rpc');
  return data as T;
}

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

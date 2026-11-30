import { SESSION_STORAGE_KEY } from './webAuth';

/**
 * ¿Qué módulos tiene la universidad de la cuenta de ESTE navegador?
 *
 * Igual que la app: la universidad la resuelve el servidor por identidad
 * (`get_client_bootstrap` → `university.modules`) y un módulo AUSENTE cuenta
 * como encendido (`UniversityConfig.has`). El Ranking es el módulo
 * `portal_grades`: solo existe donde la app lee notas del portal (hoy, la UNSA).
 *
 * Esto es SOLO para pintar la navegación sin esperar a la red: la caché va
 * atada al uid de la sesión, y el servidor sigue decidiendo cada lectura.
 */
const KEY = 'unicali-modules';

interface Cached { uid: string; modules: Record<string, boolean>; at: number }

function sessionUid(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    const user = raw ? JSON.parse(raw)?.user : null;
    return user && user.is_anonymous !== true && typeof user.id === 'string' ? user.id : null;
  } catch {
    return null;
  }
}

/** Lectura síncrona (para la barra lateral). null = no se sabe todavía. */
export function cachedModuleOn(module: string): boolean | null {
  const uid = sessionUid();
  if (!uid) return false;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Cached | null;
    if (!c || c.uid !== uid) return null;
    return c.modules[module] !== false;
  } catch {
    return null;
  }
}

/** Pide la universidad de la cuenta y la guarda (como mucho, cada 6 h). */
export async function refreshModules(force = false): Promise<Record<string, boolean> | null> {
  const uid = sessionUid();
  if (!uid) return null;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Cached | null;
    if (!force && c && c.uid === uid && Date.now() - c.at < 6 * 3600_000) return c.modules;
  } catch { /* caché corrupta: se pide de nuevo */ }
  const { webAuthClient } = await import('./webAuth');
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_client_bootstrap');
  if (error || !data || typeof data !== 'object') return null;
  const uni = (data as Record<string, unknown>).university as Record<string, unknown> | null;
  const raw = uni && typeof uni.modules === 'object' && uni.modules ? (uni.modules as Record<string, unknown>) : {};
  const modules = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'boolean')) as Record<string, boolean>;
  try {
    localStorage.setItem(KEY, JSON.stringify({ uid, modules, at: Date.now() } satisfies Cached));
    window.dispatchEvent(new Event('unicali-modules'));
  } catch { /* sin storage: la barra no muestra el módulo, nada más */ }
  return modules;
}

export const RANKING_MODULE = 'portal_grades';

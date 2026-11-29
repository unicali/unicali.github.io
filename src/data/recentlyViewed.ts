/**
 * «Visto recientemente»: los últimos materiales abiertos en ESTE equipo.
 * Solo localStorage — sin cuenta, sin servidor, sin datos personales: guarda la
 * ruta pública de la ficha y lo que ya muestra la página. Se valida al leer
 * (alguien pudo escribir cualquier cosa en su propio localStorage).
 */
export interface RecentItem { path: string; title: string; kind: string | null; course: string | null; at: number }

const KEY = 'unicali-recent-materials';
const MAX = 8;
const PATH = /^\/d\/[1-9A-HJ-NP-Za-km-z]{10}(\/[a-z0-9-]{1,120})?$/;

export function listRecent(): RecentItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((r) => {
      const x = r as Partial<RecentItem>;
      if (typeof x.path !== 'string' || !PATH.test(x.path) || typeof x.title !== 'string') return [];
      return [{
        path: x.path,
        title: x.title.slice(0, 160),
        kind: typeof x.kind === 'string' ? x.kind : null,
        course: typeof x.course === 'string' ? x.course.slice(0, 120) : null,
        at: Number(x.at) || 0,
      }];
    }).slice(0, MAX);
  } catch {
    return [];
  }
}

export function recordRecent(item: Omit<RecentItem, 'at'>): void {
  if (!PATH.test(item.path)) return;
  try {
    const id = item.path.split('/')[2];
    const rest = listRecent().filter((r) => r.path.split('/')[2] !== id);
    localStorage.setItem(KEY, JSON.stringify([{ ...item, at: Date.now() }, ...rest].slice(0, MAX)));
  } catch { /* modo privado o sin espacio: no pasa nada */ }
}

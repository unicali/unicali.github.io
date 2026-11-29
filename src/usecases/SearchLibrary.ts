import { kindLabel } from '../lib/libraryText.js';

/**
 * Búsqueda pública de la biblioteca (CAMBIO-0069). Puro: lo usan api/library.ts
 * («lo más descargado» en el HTML del servidor), api/library-search.ts y el SPA.
 */

/** Fila de `search_public_materials` (lista blanca: sin autor ni uuid). */
export interface LibrarySearchRow {
  public_id: string;
  slug: string | null;
  title: string;
  kind: string | null;
  course_name: string | null;
  course_code: string | null;
  program_slug: string | null;
  program_name: string | null;
  academic_period: string | null;
  has_solutions: boolean;
  download_count: number;
}

export interface LibraryHit {
  path: string;
  title: string;
  kind: string | null;
  kindLabel: string;
  course: string | null;
  program: string | null;
  period: string | null;
  hasSolutions: boolean;
  downloads: number;
}

const PUBLIC_ID = /^[1-9A-HJ-NP-Za-km-z]{10}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const LIBRARY_SEARCH_MIN = 2;
export const cleanLibraryQuery = (raw: string) => raw.replace(/\s+/g, ' ').trim().slice(0, 60);

export function toLibraryHits(rows: LibrarySearchRow[]): LibraryHit[] {
  return rows.flatMap((r) => {
    if (!r || typeof r.public_id !== 'string' || !PUBLIC_ID.test(r.public_id)) return [];
    const slug = typeof r.slug === 'string' && SLUG.test(r.slug) ? r.slug : null;
    return [{
      path: `/d/${r.public_id}${slug ? `/${slug}` : ''}`,
      title: String(r.title ?? 'Material'),
      kind: r.kind ?? null,
      kindLabel: kindLabel(r.kind),
      course: r.course_name ?? null,
      program: r.program_name ?? null,
      period: r.academic_period ?? null,
      hasSolutions: Boolean(r.has_solutions),
      downloads: Number(r.download_count ?? 0),
    }];
  });
}

/** Meta de una fila: «Examen · Cálculo I · 2025-I». */
export const hitMeta = (h: LibraryHit) =>
  [h.kindLabel + (h.hasSolutions ? ' con solucionario' : ''), h.course, h.period].filter(Boolean).join(' · ');

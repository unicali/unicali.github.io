import { displayCourseName } from '../lib/libraryText.js';
import { universityLogoPath } from '../data/universityLogos.js';

/**
 * Buscador de mallas — lógica PURA (sin red ni DOM).
 * Traduce las filas de la RPC search_public_curriculum (CAMBIO-0061) a resultados
 * que la interfaz pinta tal cual. La usa api/search.ts; el SPA solo recibe esto.
 */

export interface SearchRow {
  kind: 'university' | 'program' | 'course';
  university_slug: string;
  university_short_name: string;
  program_slug: string | null;
  program_name: string | null;
  course_code: string | null;
  course_name: string | null;
  plan_year: number | null;
  score: number;
}

export interface SearchResult {
  kind: SearchRow['kind'];
  title: string;
  subtitle: string;
  path: string;
  logo: string | null;
}

export const SEARCH_MIN = 2;
export const SEARCH_MAX = 60;

/** Normaliza lo que escribe el usuario: recorta y colapsa espacios. La base hace el resto. */
export const cleanQuery = (q: string | null | undefined) => (q ?? '').replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX);

export function toSearchResults(rows: SearchRow[]): SearchResult[] {
  return rows.map((r) => {
    const logo = universityLogoPath(r.university_slug);
    if (r.kind === 'university') {
      return { kind: r.kind, title: r.university_short_name, subtitle: 'Universidad · ver carreras', path: `/malla/${r.university_slug}`, logo };
    }
    const program = displayCourseName(r.program_name ?? '');
    const base = `/malla/${r.university_slug}/${r.program_slug}`;
    if (r.kind === 'program') {
      return { kind: r.kind, title: program, subtitle: `${r.university_short_name} · Plan ${r.plan_year ?? ''}`.trim(), path: base, logo };
    }
    return {
      kind: r.kind,
      title: displayCourseName(r.course_name ?? ''),
      subtitle: `${program} · ${r.university_short_name}`,
      // ?curso= no cambia el canonical (la página declara el suyo); solo enfoca el curso.
      path: `${base}?curso=${encodeURIComponent(r.course_code ?? '')}`,
      logo,
    };
  });
}

export const KIND_LABEL: Record<SearchResult['kind'], string> = {
  university: 'Universidades',
  program: 'Carreras',
  course: 'Cursos',
};

/**
 * Iconografía de UniCali: área de cada carrera y tipo de cada material.
 *
 * Datos puros (trazos SVG de 24×24, línea de 1.6 como en STODUKO), sin React:
 * los usa el HTML del servidor (api/*.ts) y el SPA, así que el ícono es el mismo
 * con y sin JavaScript. El área se deduce del NOMBRE de la carrera: no hace falta
 * ningún dato nuevo en la base y una carrera nueva recibe ícono sola.
 */

export type AreaId =
  | 'code' | 'health' | 'mind' | 'law' | 'business' | 'chat' | 'art' | 'building'
  | 'leaf' | 'science' | 'book' | 'engineering' | 'general';

const AREA_PATHS: Record<AreaId, string> = {
  code: 'M3 4h18v12H3zM8 20h8M12 16v4M9 8l-2 2 2 2M15 8l2 2-2 2',
  health: 'M3 12h4l2-5 4 10 2-5h6',
  mind: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  law: 'M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z',
  business: 'M4 20V11M10 20V5M16 20v-7M2 20h20',
  chat: 'M4 5h16v11H9l-5 4z',
  art: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.9-.7-1.2-.7-2 0-.8.6-1.5 1.5-1.5H17a4 4 0 0 0 4-4c0-5-4-9-9-9zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01',
  building: 'M3 21h18M5 21V10l7-6 7 6v11M10 21v-5h4v5',
  leaf: 'M5 19C5 10 11 5 20 5c0 9-5 14-14 14zM5 19l7-7',
  science: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9',
  book: 'M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h14',
  engineering: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
  general: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
};

/** Orden = prioridad: «Ingeniería de Sistemas» es código antes que ingeniería. */
const AREA_RULES: Array<[AreaId, RegExp]> = [
  ['code', /sistemas|software|informatic|computac|ciencia de datos|ciencias de la computacion/],
  ['health', /medicin|enfermer|odontolog|obstetric|nutric|farmac|salud|tecnologia medica|bioquimic/],
  ['mind', /psicolog/],
  ['law', /derecho|ciencia politica|ciencias politicas/],
  ['art', /\bartes?\b|music|danza|teatro|diseno|plastica/],
  ['building', /arquitect|urban/],
  ['chat', /comunicac|periodis|traduc|publicidad|idioma/],
  ['leaf', /biolog|agron|agro|ambient|forestal|pesquer|veterin|zootec|ecolog/],
  ['business', /econom|contab|administr|negocio|banca|finanz|gestion|marketing|turismo|hoteler|relaciones industriales|comercio/],
  ['science', /fisica|quimic|matemat|estadist|geolog|geofis/],
  ['book', /educac|literat|filosof|historia|antropolog|sociolog|trabajo social|lengua|letras|humanid/],
  ['engineering', /ingenier|mecanic|electr|civil|minas|industrial|metalurg|sanitaria|materiales|pesquera/],
];

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function areaFor(careerName: string): AreaId {
  const name = fold(careerName);
  for (const [id, rule] of AREA_RULES) if (rule.test(name)) return id;
  return 'general';
}

export type KindGlyph = 'exam' | 'practice' | 'notes' | 'slides' | 'file';

const KIND_PATHS: Record<KindGlyph, string> = {
  exam: 'M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 4-4',
  practice: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4',
  notes: 'M5 4h14v17H5zM9 4v17M12 9h4M12 13h4',
  slides: 'M3 5h18v11H3zM12 16v4M8 20h8',
  file: 'M6 3h9l4 4v14H6zM14 3v5h5',
};

/** Tipo de material (exam, lab, notes…) → glifo y tono. */
export function kindGlyph(kind: string | null | undefined): KindGlyph {
  switch (kind) {
    case 'exam': case 'continuous_assessment': return 'exam';
    case 'lab': case 'assignment': case 'tif': return 'practice';
    case 'notes': case 'summary': case 'reading': case 'syllabus': return 'notes';
    case 'slides': return 'slides';
    default: return 'file';
  }
}

export const areaPath = (id: AreaId) => AREA_PATHS[id];
export const kindPath = (g: KindGlyph) => KIND_PATHS[g];

/** El mismo SVG en texto, para el HTML del servidor. */
export const svgIcon = (d: string, size = 20) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
  `stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

/** Íconos de interfaz (muro). */
export const UI_PATHS = {
  heart: 'M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.3 5c2 0 3.2 1.1 3.9 2.2h3.6C14.5 6.1 15.7 5 17.7 5 21 5 22.7 8.4 21.2 11.4 19 15.6 12 20 12 20z',
  comment: 'M4 5h16v11H9l-5 4z',
  // Incógnito (sombrero y gafas), el mismo glifo que la app. Era una máscara de
  // teatro: leía el anónimo como «confesión», y anónimo también es una duda o un aviso.
  incognito: 'M3 10h18M6 10l1.6-5h8.8L18 10M5 16a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M14 16a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M10 16h4',
  pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  upload: 'M12 16V4M7 9l5-5 5 5M5 20h14',
  image: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01',
} as const;

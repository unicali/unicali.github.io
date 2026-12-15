/**
 * Nombre de cada universidad tal como lo escribe quien la busca en Google.
 *
 * La sigla sola a veces es ambigua: «UNSA» es también la Universidad Nacional de
 * Salta (UNSa, Argentina), y «malla UNSA» compite con la UNSAAC de Cusco. Esas
 * búsquedas las ganaban otros sitios porque nuestros títulos decían solo «UNSA».
 * En títulos, H1 y descripciones se usa este nombre; en el resto del texto basta
 * la sigla.
 *
 * La tabla vive en universityNames.json porque también la lee el generador de
 * páginas (scripts/seo/generate-pages.mjs). Solo entran las siglas con un choque real. Una universidad nueva sin choque
 * conocido no necesita fila: se usa su sigla tal cual (UCSM, UCSP, UTP…).
 */
import table from './universityNames.json' with { type: 'json' };

const SEARCH_NAMES: Readonly<Record<string, string>> = table.names;

/** «UNSA Arequipa» para la UNSA; la sigla de siempre para las demás. */
export const universitySearchName = (slug: string, shortName: string): string =>
  Object.prototype.hasOwnProperty.call(SEARCH_NAMES, slug) ? SEARCH_NAMES[slug] : shortName;

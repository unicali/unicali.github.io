/** Abre la paleta de búsqueda global (la escucha SearchPalette, una sola instancia). */
export const OPEN_SEARCH_EVENT = 'unicali:open-search';

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

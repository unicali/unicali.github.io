/**
 * Enlaces dentro del texto de un post o comentario (SPEC-0014, F1).
 *
 * ESPEJO de `lib/core/navigation/content_links.dart` en la app, con los mismos
 * casos de prueba (`ContentLinks.test.ts` ↔ `test/core/content_links_test.dart`).
 * Si cambias una regla aquí, cámbiala allí.
 *
 * - Solo `http://`, `https://` o `www.`: un dominio suelto («notas.pdf»,
 *   «unsa.edu.pe») no es enlace.
 * - La puntuación final de la frase queda fuera; un `)` o `]` final solo se
 *   recorta si no tiene pareja dentro del enlace.
 * - Una URL con usuario (`https://instagram.com@evil.com`) se queda como texto:
 *   es el disfraz clásico del destino.
 * - Lo de UniCali se decide por HOST EXACTO, nunca por subcadena.
 */

export interface LinkMatch {
  start: number;
  end: number;
  text: string;
  url: URL;
}

export type ContentPiece =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string; url: URL };

export const MAX_LINK_LENGTH = 2048;
export const UNICALI_HOSTS = new Set(['unicali.app', 'www.unicali.app']);

const LINK_START = /(?<![\w@/.])(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const TRAILING = '.,;:!?\'"…';

const count = (s: string, ch: string) => s.split(ch).length - 1;

function trimTrailing(s: string): string {
  let out = s;
  while (out.length) {
    const last = out[out.length - 1];
    if (TRAILING.includes(last)) { out = out.slice(0, -1); continue; }
    if (last === ')' && count(out, ')') > count(out, '(')) { out = out.slice(0, -1); continue; }
    if (last === ']' && count(out, ']') > count(out, '[')) { out = out.slice(0, -1); continue; }
    break;
  }
  return out;
}

export function linkUrlOf(raw: string): URL | null {
  if (!raw || raw.length > MAX_LINK_LENGTH) return null;
  const withScheme = raw.toLowerCase().startsWith('www.') ? `https://${raw}` : raw;
  let url: URL;
  try { url = new URL(withScheme); } catch { return null; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  const host = url.hostname;
  if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;
  return url;
}

export function linkTokens(content: string): LinkMatch[] {
  if (!content) return [];
  const out: LinkMatch[] = [];
  for (const m of content.matchAll(LINK_START)) {
    const text = trimTrailing(m[0]);
    const url = linkUrlOf(text);
    if (!url || m.index === undefined) continue;
    out.push({ start: m.index, end: m.index + text.length, text, url });
  }
  return out;
}

/** El texto en trozos de texto y enlace, en orden y sin trozos vacíos. */
export function splitLinks(content: string): ContentPiece[] {
  if (!content) return [];
  const out: ContentPiece[] = [];
  let cursor = 0;
  for (const l of linkTokens(content)) {
    if (l.start > cursor) out.push({ kind: 'text', text: content.slice(cursor, l.start) });
    out.push({ kind: 'link', text: l.text, url: l.url });
    cursor = l.end;
  }
  if (cursor < content.length) out.push({ kind: 'text', text: content.slice(cursor) });
  return out;
}

export const isUnicaliLink = (url: URL) =>
  (url.protocol === 'https:' || url.protocol === 'http:') && UNICALI_HOSTS.has(url.hostname.toLowerCase());

/** El host que se enseña en el aviso: sin `www.` y en minúsculas. */
export function displayHostOf(url: URL): string {
  const h = url.hostname.toLowerCase();
  return h.startsWith('www.') ? h.slice(4) : h;
}

/**
 * ¿Dominio internacionalizado? `URL` ya lo entrega en punycode (`xn--`), que es
 * justo lo que impide que «аpple» con «а» cirílica se lea igual que «apple».
 */
export const hostLooksInternational = (url: URL) =>
  url.hostname.startsWith('xn--') || url.hostname.includes('.xn--');

/** Atributos de un enlace escrito por una persona (Google: contenido de usuario). */
export const UGC_REL = 'ugc nofollow noopener noreferrer';

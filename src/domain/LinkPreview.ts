/**
 * Tarjeta Open Graph del primer enlace de un post (SPEC-0014, F2).
 *
 * Espejo de `link_preview.dart` en la app. La genera el servidor una vez al
 * publicar; aquí solo se decodifica con tolerancia (sin título o sin URL
 * http(s) → no hay tarjeta) y se exige que la imagen venga de nuestro CDN:
 * una imagen de terceros sería un píxel de rastreo, y la CSP la bloquearía.
 */
export interface LinkPreview {
  /** Texto, no `URL`: la página pública la incrusta como JSON para hidratar, y
   *  un objeto `URL` llega al navegador convertido en cadena. */
  url: string;
  host: string;
  title: string;
  description: string | null;
  siteName: string | null;
  imageUrl: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
}

export const MEDIA_HOST = 'media.unicali.app';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : null);

export function toLinkPreview(raw: unknown): LinkPreview | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const title = text(r.title);
  let url: URL;
  try { url = new URL(String(r.url ?? '')); } catch { return null; }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !title) return null;
  let image = text(r.image_url);
  try {
    const u = image ? new URL(image) : null;
    if (!u || u.protocol !== 'https:' || u.hostname !== MEDIA_HOST) image = null;
  } catch { image = null; }
  return {
    url: url.href,
    host: text(r.host) ?? url.hostname,
    title,
    description: text(r.description),
    siteName: text(r.site_name),
    imageUrl: image,
    imageWidth: image ? int(r.image_width) : null,
    imageHeight: image ? int(r.image_height) : null,
  };
}

/** Apaisada (≈ 1.91:1) → tarjeta grande; si no, compacta con miniatura. */
export const hasWideImage = (p: LinkPreview) =>
  !!p.imageUrl && !!p.imageWidth && !!p.imageHeight && p.imageWidth / p.imageHeight >= 1.5;

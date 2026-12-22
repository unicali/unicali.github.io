/**
 * Construcción pura de la vista pública del Muro, compartida por api/post.ts y
 * api/wall.ts (y por eso aquí y no en cada función: una tarjeta de post se
 * pinta igual en su página y en el hub).
 *
 * Lee SOLO lo que devuelven las RPCs públicas (`get_public_post`,
 * `get_public_wall_community`), que ya son una lista blanca. Nunca recibe ni
 * produce uuid, avatar, carrera, lugar o comentarios.
 */
import type { WallMedia, WallPostCard } from './wallData.js';
import { toLinkPreview } from '../domain/LinkPreview.js';

export const SITE_URL = 'https://www.unicali.app';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.mantra.unsap';
export const ANDROID_PACKAGE = 'com.mantra.unsap';
export const ANONYMOUS_NAME = 'Anónimo';

/** Tono estable del avatar (0–7) a partir del apodo: la misma persona, el mismo color. */
export function avatarTone(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h % 8;
}

/** Fila tal como la devuelven las RPCs públicas del Muro. */
export interface PublicPostRow {
  public_id: string;
  content: string | null;
  published_at: string | null;
  likes_count: number | null;
  comments_count: number | null;
  is_anonymous: boolean | null;
  author_nickname: string | null;
  author_verification_level: number | null;
  media: unknown;
  indexable: boolean | null;
  link_preview?: unknown;
}

/** La insignia marca distinción (nivel ≥ 2), igual que en la app (verification_tier.dart). */
const BADGE_FROM = 2;

export const postPath = (publicId: string) => `/p/${publicId}`;

/** CDN de medios del muro (R2 detrás de Cloudflare). Única fuente de fotos y videos. */
export const MEDIA_BASE = 'https://media.unicali.app/';
// Clave de objeto como las escribe el servidor: p/<uuid>/t.webp, p/<uuid>/v.mp4…
const MEDIA_KEY = /^[a-z]\/[0-9a-f-]{36}\/[a-z0-9_-]{1,24}\.(webp|jpe?g|png|mp4)$/;

/** Clave relativa (post_media_json) o URL ya completa → URL de NUESTRO CDN, o null. */
function mediaUrl(key: unknown, full: unknown): string | null {
  if (typeof key === 'string' && MEDIA_KEY.test(key)) return MEDIA_BASE + key;
  if (typeof full === 'string' && full.startsWith(MEDIA_BASE) && MEDIA_KEY.test(full.slice(MEDIA_BASE.length))) return full;
  return null;
}

export function toWallMedia(raw: unknown): WallMedia[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((m) => {
    if (!m || typeof m !== 'object') return [];
    const r = m as Record<string, unknown>;
    const kind = r.kind === 'video' ? 'video' : r.kind === 'image' ? 'image' : null;
    // Solo nuestro CDN de medios y claves con la forma del servidor: nada que el contenido pueda inyectar.
    const thumb = mediaUrl(r.thumb_key, r.thumb);
    if (!kind || !thumb) return [];
    const url = r.unavailable === true ? null : mediaUrl(r.full_key, r.url);
    return [{
      kind,
      thumb,
      url,
      width: typeof r.width === 'number' ? r.width : null,
      height: typeof r.height === 'number' ? r.height : null,
      alt: typeof r.alt === 'string' ? r.alt : null,
      durationMs: typeof r.duration_ms === 'number' ? r.duration_ms : null,
    }];
  });
}

export function toWallCard(row: PublicPostRow): WallPostCard {
  const anonymous = row.is_anonymous !== false || !row.author_nickname;
  const text = row.content ?? '';
  const authorName = anonymous ? ANONYMOUS_NAME : (row.author_nickname as string);
  // Sin texto alternativo, Google no sabe qué muestra la foto: usamos el autor y el inicio del post.
  const fallbackAlt = `Foto de la publicación de ${authorName}` + (text.trim() ? `: ${excerpt(text, 90)}` : '');
  return {
    path: postPath(row.public_id),
    text,
    authorName,
    isAnonymous: anonymous,
    verified: !anonymous && Number(row.author_verification_level ?? 0) >= BADGE_FROM,
    publishedAt: row.published_at ?? '',
    likes: Number(row.likes_count ?? 0),
    comments: Number(row.comments_count ?? 0),
    media: toWallMedia(row.media).map((m) => (m.alt?.trim() ? m : { ...m, alt: fallbackAlt })),
    linkPreview: toLinkPreview(row.link_preview),
  };
}

/** Primera línea útil del post, sin saltos, para títulos y descripciones. */
export function excerpt(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

/** "17 de octubre de 2026" (zona de Arequipa: la fecha que vio el estudiante). */
export function formatDateEs(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Lima',
  }).format(d);
}

/** Abre la app aunque el App Link no esté verificado; si no está, va a Play. */
export const intentUrl = (path: string) =>
  `intent://www.unicali.app${path}#Intent;scheme=https;package=${ANDROID_PACKAGE};` +
  `S.browser_fallback_url=${encodeURIComponent(PLAY_STORE_URL)};end`;

/** DiscussionForumPosting: lo que Google recomienda para contenido de usuarios. */
export function postingJsonLd(card: WallPostCard, canonical: string, hubUrl: string | null) {
  const images = card.media.map((m) => m.thumb);
  const videos = card.media
    .filter((m) => m.kind === 'video' && m.url)
    .map((m) => ({
      '@type': 'VideoObject',
      name: excerpt(card.text, 80) || 'Video en el Muro de UniCali',
      thumbnailUrl: m.thumb,
      contentUrl: m.url,
      uploadDate: card.publishedAt || undefined,
      duration: m.durationMs ? `PT${Math.round(m.durationMs / 1000)}S` : undefined,
    }));
  return {
    '@type': 'DiscussionForumPosting',
    '@id': `${canonical}#post`,
    url: canonical,
    mainEntityOfPage: canonical,
    text: card.text,
    headline: excerpt(card.text, 110) || undefined,
    datePublished: card.publishedAt || undefined,
    author: { '@type': 'Person', name: card.authorName },
    image: images.length ? images : undefined,
    video: videos.length ? videos : undefined,
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: card.likes },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/CommentAction', userInteractionCount: card.comments },
    ],
    isPartOf: hubUrl ? { '@type': 'CollectionPage', url: hubUrl } : undefined,
  };
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Mismo marcado que src/ui/PostMedia.tsx, para el HTML del servidor. */
export function postMediaHtml(items: WallMedia[], compact = false): string {
  if (!items.length) return '';
  const cells = items.map((m) => {
    if (m.kind === 'video') {
      return m.url
        ? `<video class="post-media__item" controls playsinline preload="none" poster="${attr(m.thumb)}" src="${attr(m.url)}"></video>`
        : `<div class="post-media__item post-media__gone">Este video ya no está disponible</div>`;
    }
    const src = compact ? m.thumb : (m.url ?? m.thumb);
    return `<img class="post-media__item" src="${attr(src)}" alt="${attr(m.alt ?? '')}" loading="lazy"` +
      (m.width ? ` width="${m.width}"` : '') + (m.height ? ` height="${m.height}"` : '') + '>';
  }).join('');
  return `<div class="post-media post-media--n${Math.min(items.length, 4)}${compact ? ' post-media--compact' : ''}">${cells}</div>`;
}

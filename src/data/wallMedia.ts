import { webAuthClient } from './webAuth';

/**
 * Fotos y videos del muro desde la web. Mismo contrato que la app
 * (post_media_datasource.dart, docs/architecture/muro-imagenes-2026-10.md):
 *
 *   1. preparar EN EL NAVEGADOR: miniatura WebP (720 px) + grande WebP (1600 px).
 *      Re-codificar borra el EXIF (también el GPS). En video: póster WebP y las
 *      cajas `udta`/`meta` de `moov` renombradas a `free` (la ubicación).
 *   2. reserve-post-media → intent + dos URL firmadas (la CLAVE la genera la base:
 *      p/<uuid4>/…, sin el id del autor; una confesión no se des-anonimiza por la URL).
 *   3. PUT directo a R2 (CORS solo desde unicali.app, solo PUT).
 *   4. confirm-post-media: el servidor lee los bytes y decide (tamaño, formato,
 *      SHA-256, dimensiones, duración, códec, sin ubicación). Nada de aquí es
 *      una garantía: solo evita subir algo que el servidor va a rechazar.
 */

export const MAX_PHOTOS = 4;
const THUMB_SIDE = 720;
const FULL_SIDE = 1600;
const MAX_THUMB_BYTES = 524_288;
const MAX_FULL_BYTES = 4_194_304;
const MAX_VIDEO_BYTES = 20_971_520; // campus_post_video_max_bytes
const MAX_VIDEO_SECONDS = 30; // campus_post_video_max_seconds
const MAX_VIDEO_PIXELS = 1_100_000;
const CACHE_CONTROL = 'public, max-age=604800, immutable';

export type MediaProblem =
  | 'not_supported' | 'webp_unsupported' | 'too_big' | 'video_too_long' | 'video_too_big_resolution'
  | 'video_format' | 'video_alone' | 'too_many' | 'budget' | 'disabled' | 'expired' | 'rejected' | 'network';

export class MediaError extends Error {
  readonly problem: MediaProblem;
  constructor(problem: MediaProblem) {
    super(problem);
    this.problem = problem;
  }
}

export interface PreparedMedia {
  kind: 'image' | 'video';
  thumb: Blob;
  full: Blob;
  fullType: 'image/webp' | 'video/mp4';
  previewUrl: string;
  name: string;
}

/* ── Preparación ───────────────────────────────────────────────────────── */

function fit(w: number, h: number, side: number) {
  const longest = Math.max(w, h);
  if (longest <= side) return { w, h };
  const k = side / longest;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

async function encodeWebp(src: CanvasImageSource, w: number, h: number, side: number, quality: number, cap: number): Promise<Blob> {
  const t = fit(w, h, side);
  const canvas = document.createElement('canvas');
  canvas.width = t.w;
  canvas.height = t.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new MediaError('not_supported');
  ctx.drawImage(src, 0, 0, t.w, t.h);
  // Si pesa de más, se baja la calidad (nunca el tope del servidor).
  for (let q = quality; q >= 0.4; q -= 0.1) {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', q));
    // Safari antiguo devuelve PNG aunque se pida WebP: el servidor lo rechazaría.
    if (!blob || blob.type !== 'image/webp') throw new MediaError('webp_unsupported');
    if (blob.size <= cap) return blob;
  }
  throw new MediaError('too_big');
}

export async function prepareImage(file: File): Promise<PreparedMedia> {
  if (!file.type.startsWith('image/')) throw new MediaError('not_supported');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new MediaError('not_supported');
  }
  try {
    const thumb = await encodeWebp(bitmap, bitmap.width, bitmap.height, THUMB_SIDE, 0.7, MAX_THUMB_BYTES);
    const full = await encodeWebp(bitmap, bitmap.width, bitmap.height, FULL_SIDE, 0.8, MAX_FULL_BYTES);
    return { kind: 'image', thumb, full, fullType: 'image/webp', previewUrl: URL.createObjectURL(thumb), name: file.name };
  } finally {
    bitmap.close();
  }
}

/** Recorre cajas MP4 de un nivel. */
function* mp4Boxes(b: Uint8Array, from: number, to: number) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let o = from;
  while (o + 8 <= to) {
    let size = dv.getUint32(o);
    const type = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
    let header = 8;
    if (size === 1) {
      if (o + 16 > to) return;
      size = Number(dv.getBigUint64(o + 8));
      header = 16;
    } else if (size === 0) {
      size = to - o;
    }
    if (size < header || o + size > to) return;
    yield { type, start: o, payload: o + header, end: o + size };
    o += size;
  }
}

/**
 * Lo mismo que hace la app: dentro de `moov`, `udta` y `meta` pasan a llamarse
 * `free`. Ahí viven el GPS de Android (©xyz) y el de iPhone (quicktime.location);
 * un reproductor ignora `free`, así que el video sigue igual. Devuelve el códec.
 */
function neutralizeMp4(b: Uint8Array): { codec: string | null } {
  let codec: string | null = null;
  for (const top of mp4Boxes(b, 0, b.length)) {
    if (top.type !== 'moov') continue;
    for (const child of mp4Boxes(b, top.payload, top.end)) {
      if (child.type === 'udta' || child.type === 'meta') {
        b.set([0x66, 0x72, 0x65, 0x65], child.start + 4); // 'free'
      }
    }
    // Códec del primer stsd de video (avc1, hvc1…), solo para avisar antes de subir.
    const text = new TextDecoder('latin1').decode(b.subarray(top.payload, Math.min(top.end, top.payload + 2_000_000)));
    const m = /stsd[\s\S]{8,16}?(avc1|avc3|hvc1|hev1|av01|vp09)/.exec(text);
    codec = m ? m[1] : null;
  }
  return { codec };
}

export async function prepareVideo(file: File): Promise<PreparedMedia> {
  if (file.type !== 'video/mp4' && !/\.mp4$/i.test(file.name)) throw new MediaError('video_format');
  if (file.size > MAX_VIDEO_BYTES) throw new MediaError('too_big');

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    await new Promise<void>((res, rej) => {
      video.onloadeddata = () => res();
      video.onerror = () => rej(new MediaError('video_format'));
    });
    if (!Number.isFinite(video.duration) || video.duration > MAX_VIDEO_SECONDS + 0.5) throw new MediaError('video_too_long');
    if (video.videoWidth * video.videoHeight > MAX_VIDEO_PIXELS) throw new MediaError('video_too_big_resolution');
    // Póster: un fotograma del inicio.
    await new Promise<void>((res) => {
      video.onseeked = () => res();
      video.currentTime = Math.min(0.2, video.duration / 2);
    });
    const thumb = await encodeWebp(video, video.videoWidth, video.videoHeight, THUMB_SIDE, 0.7, MAX_THUMB_BYTES);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const { codec } = neutralizeMp4(bytes);
    if (codec && codec !== 'avc1') throw new MediaError('video_format');
    const full = new Blob([bytes], { type: 'video/mp4' });
    return { kind: 'video', thumb, full, fullType: 'video/mp4', previewUrl: URL.createObjectURL(thumb), name: file.name };
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute('src');
  }
}

/* ── Subida ────────────────────────────────────────────────────────────── */

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function toMediaProblem(code: string | undefined): MediaProblem {
  switch (code) {
    case 'MEDIA_BUDGET_EXCEEDED': case 'MEDIA_INTENT_FLOOD': return 'budget';
    case 'MEDIA_TOO_MANY': return 'too_many';
    case 'MEDIA_VIDEO_ALONE': return 'video_alone';
    case 'MEDIA_DISABLED': case 'MEDIA_VIDEO_DISABLED': return 'disabled';
    case 'MEDIA_VIDEO_TOO_LARGE': return 'too_big';
    case 'VIDEO_TOO_LONG': return 'video_too_long';
    case 'VIDEO_NOT_MP4': case 'VIDEO_CODEC_REJECTED': case 'VIDEO_HAS_LOCATION': return 'video_format';
    case 'DIMENSIONS_REJECTED': return 'video_too_big_resolution';
    case 'INTENT_EXPIRED': return 'expired';
    case 'NOT_AN_IMAGE': case 'SIZE_MISMATCH': case 'HASH_MISMATCH': case 'NOT_UPLOADED': return 'rejected';
    default: return 'network';
  }
}

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const db = await webAuthClient();
  const { data, error } = await db.functions.invoke(fn, { body });
  if (error) {
    let code: string | undefined;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') code = ((await ctx.json()) as { code?: string }).code;
    } catch { /* sin cuerpo */ }
    throw new MediaError(toMediaProblem(code));
  }
  return data as T;
}

async function put(url: string, blob: Blob, type: string): Promise<void> {
  if (!url.startsWith('https://')) throw new MediaError('network');
  const res = await fetch(url, { method: 'PUT', body: blob, headers: { 'Content-Type': type, 'Cache-Control': CACHE_CONTROL } });
  if (!res.ok) throw new MediaError(res.status === 403 ? 'expired' : 'network');
}

interface Reservation { intent_id: string; thumb_url?: string; full_url?: string; reused?: boolean }

/** Sube las piezas y devuelve los intents verificados, listos para adjuntar al post. */
export async function uploadMedia(items: PreparedMedia[], onProgress?: (done: number, total: number) => void): Promise<string[]> {
  if (!items.length) return [];
  if (items.length > MAX_PHOTOS) throw new MediaError('too_many');
  if (items.some((i) => i.kind === 'video') && items.length > 1) throw new MediaError('video_alone');

  const hashes = await Promise.all(items.map((i) => sha256Hex(i.full)));
  const { media } = await invoke<{ media: Reservation[] }>('reserve-post-media', {
    items: items.map((i, k) => ({
      thumb_bytes: i.thumb.size, full_bytes: i.full.size, alt: null, kind: i.kind,
      ...(items.length === 1 ? { full_sha256: hashes[k] } : {}),
    })),
  });
  if (!Array.isArray(media) || media.length !== items.length) throw new MediaError('network');

  let done = 0;
  const total = items.length * 2;
  onProgress?.(0, total);
  for (let k = 0; k < items.length; k++) {
    const r = media[k];
    if (!r.reused) {
      await put(r.thumb_url ?? '', items[k].thumb, 'image/webp');
      onProgress?.(++done, total);
      await put(r.full_url ?? '', items[k].full, items[k].fullType);
      onProgress?.(++done, total);
      await invoke('confirm-post-media', { intent_id: r.intent_id });
    } else {
      done += 2;
      onProgress?.(done, total);
    }
  }
  return media.map((m) => m.intent_id);
}

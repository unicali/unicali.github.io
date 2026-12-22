import { toLinkPreview, type LinkPreview } from '../domain/LinkPreview';
import { webAuthClient } from './webAuth';
import { toWallMedia } from '../lib/wallView';
import type { WallMedia } from '../lib/wallData';

/**
 * Muro de miembro en la web (SPEC-0008, fase 4a: leer + «me gusta»).
 * Mismos contratos que la app:
 *   · search_campus_feed (miembros; enmascara anónimos: sin user_id ni nombre —
 *     comprobado 2026-11-29: 25/25 anónimos sin identidad)
 *   · post_likes: alta/baja directa de la fila propia. El servidor pone la hora,
 *     exige ser miembro y actualiza los contadores (CAMBIO-0066).
 */

export interface MemberPost {
  id: string;
  content: string;
  author: string;
  avatarUrl: string | null;
  career: string | null;
  isAnonymous: boolean;
  createdAt: string;
  likes: number;
  comments: number;
  likedByMe: boolean;
  isMine: boolean;
  media: WallMedia[];
  linkPreview: LinkPreview | null;
}

function toPost(r: Record<string, unknown>): MemberPost {
  return {
    id: String(r.id),
    content: String(r.content ?? ''),
    author: String(r.author_nickname ?? (r.is_anonymous ? 'Confesión' : 'Usuario')),
    avatarUrl: typeof r.author_avatar_url === 'string' && r.author_avatar_url.startsWith('https://') ? r.author_avatar_url : null,
    career: typeof r.author_career === 'string' ? r.author_career : null,
    isAnonymous: Boolean(r.is_anonymous),
    createdAt: String(r.created_at),
    likes: Number(r.likes_count ?? 0),
    comments: Number(r.comments_count ?? 0),
    likedByMe: Boolean(r.liked_by_me),
    isMine: Boolean(r.is_mine),
    media: toWallMedia(r.media).slice(0, 4),
    linkPreview: toLinkPreview(r.link_preview),
  };
}

/** null = sin cuenta o sin perfil (se muestra el muro público). */
export async function loadMemberFeed(universitySlug: string, offset = 0): Promise<MemberPost[] | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const { data, error } = await db.rpc('search_campus_feed', {
    p_query: '',
    p_university_slugs: [universitySlug],
    p_limit: 20,
    p_offset: Math.max(0, offset),
  });
  if (error) return null; // no es miembro o la base no responde: el muro público sigue ahí
  return Array.isArray(data) ? data.map((r) => toPost(r as Record<string, unknown>)) : [];
}

/** Da o quita el «me gusta». Devuelve el estado final; lanza si el servidor lo rechaza. */
export async function setLike(postId: string, like: boolean): Promise<boolean> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) throw new Error('NO_SESSION');
  const uid = session.user.id;
  if (like) {
    const { error } = await db.from('post_likes').insert({ post_id: postId, user_id: uid });
    // 23505 = ya existía: el estado final es «me gusta», igual que se pidió.
    if (error && error.code !== '23505') throw new Error(error.code ?? 'LIKE_FAILED');
  } else {
    const { error } = await db.from('post_likes').delete().eq('post_id', postId).eq('user_id', uid);
    if (error) throw new Error(error.code ?? 'UNLIKE_FAILED');
  }
  return like;
}

/* ── Fase 4b: publicar y comentar ──────────────────────────────────────────
 * Mismo camino que la app (campus_repository.createPost / createComment):
 * INSERT directo; el servidor decide todo lo demás. Comprobado con un cliente
 * modificado (CAMBIO-0068): reescribe contadores, fechas, apodo, carrera, foto
 * e identificador; exige ser miembro verificado; frena ráfagas; rechaza vacíos
 * y comunidades de otra universidad. Aquí solo se envía lo que la persona escribe.
 */

export const MAX_TEXT = 2000;

export type WallWriteProblem = 'rate_limited' | 'empty' | 'too_long' | 'not_allowed' | 'network';

export class WallWriteError extends Error {
  readonly problem: WallWriteProblem;
  constructor(problem: WallWriteProblem) {
    super(problem);
    this.problem = problem;
  }
}

function toWriteProblem(err: { code?: string; message?: string }): WallWriteProblem {
  const msg = err.message ?? '';
  if (msg.includes('RATE_LIMIT_EXCEEDED')) return 'rate_limited';
  if (err.code === '23514') return msg.includes('max_len') ? 'too_long' : 'empty';
  if (err.code === '42501' || msg.includes('COMMUNITY_FORBIDDEN')) return 'not_allowed';
  return 'network';
}

/** Con quién publico y en qué muro: solo se publica en el de la propia universidad. */
export interface WallIdentity { nickname: string; universitySlug: string | null; isBanned: boolean }

export async function loadWallIdentity(): Promise<WallIdentity | null> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return null;
  const [{ data: rows }, { data: verdict }] = await Promise.all([db.rpc('get_my_full_profile'), db.rpc('check_my_identity')]);
  const p = Array.isArray(rows) ? rows[0] : null;
  if (!p) return null;
  const short = (verdict as { university?: string | null } | null)?.university ?? null;
  let universitySlug: string | null = null;
  if (short) {
    const { data: u } = await db.from('universities').select('slug').eq('short_name', short).maybeSingle();
    universitySlug = typeof u?.slug === 'string' ? u.slug : null;
  }
  return { nickname: String(p.nickname ?? ''), universitySlug, isBanned: Boolean(p.is_banned) };
}

function cleanText(text: string): string {
  const t = text.trim();
  if (!t) throw new WallWriteError('empty');
  if (t.length > MAX_TEXT) throw new WallWriteError('too_long');
  return t;
}

export async function createPost(
  text: string, nickname: string, anonymous: boolean, mediaIntentIds: string[] = [], linkPreviewOff = false,
): Promise<void> {
  const content = cleanText(text);
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) throw new WallWriteError('not_allowed');
  const { error } = await db.from('posts').insert({
    user_id: session.user.id,
    content,
    author_nickname: nickname, // el servidor lo reemplaza por el del perfil (o lo oculta si es anónimo)
    is_anonymous: anonymous,
    // Instrucción para el trigger attach_post_media: si algún intent no está
    // verificado o no es de quien publica, el INSERT entero se aborta.
    ...(mediaIntentIds.length ? { media_intent_ids: mediaIntentIds } : {}),
    // Instrucción (SPEC-0014): la X del compositor; el servidor no asigna tarjeta.
    ...(linkPreviewOff ? { link_preview_off: true } : {}),
  });
  if (error) throw new WallWriteError(toWriteProblem(error));
}

export interface MemberComment {
  id: string;
  content: string;
  author: string;
  isAnonymous: boolean;
  createdAt: string;
  isMine: boolean;
  isReply: boolean;
}

export async function loadComments(postId: string): Promise<MemberComment[] | null> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_post_comments', { p_post_id: postId });
  if (error || !Array.isArray(data)) return null;
  // Nunca se usa user_id (en los anónimos llega vacío; aun así, la web no lo lee).
  return data.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    content: String(r.content ?? ''),
    author: String(r.author_nickname ?? (r.is_anonymous ? 'Anónimo' : 'Usuario')),
    isAnonymous: Boolean(r.is_anonymous),
    createdAt: String(r.created_at),
    isMine: Boolean(r.is_mine),
    isReply: r.root_comment_id != null,
  }));
}

export async function createComment(postId: string, text: string, nickname: string, anonymous: boolean): Promise<void> {
  const content = cleanText(text);
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session) throw new WallWriteError('not_allowed');
  const { error } = await db.from('comments').insert({
    user_id: session.user.id,
    post_id: postId,
    content,
    author_nickname: nickname,
    is_anonymous: anonymous,
  });
  if (error) throw new WallWriteError(toWriteProblem(error));
}

/** Borra lo propio. La política solo deja borrar filas cuyo user_id es el de la sesión. */
export async function deleteOwn(table: 'posts' | 'comments', id: string): Promise<void> {
  const db = await webAuthClient();
  const { error } = await db.from(table).delete().eq('id', id);
  if (error) throw new WallWriteError('network');
}

export type LinkLookupStatus = 'no_link' | 'pending' | 'ready' | 'none';
export interface LinkLookup { status: LinkLookupStatus; url: string | null; preview: LinkPreview | null }

/**
 * La tarjeta del primer enlace mientras se escribe (SPEC-0014 F3). La pide el
 * servidor con la misma regla y la misma fila que usará el post: lo que se ve
 * es lo que se publica. Estados desconocidos ('off', 'rate_limited') = 'none'.
 */
export async function requestLinkPreview(text: string): Promise<LinkLookup> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('request_link_preview', { p_text: text });
  if (error || !data || typeof data !== 'object') return { status: 'none', url: null, preview: null };
  const r = data as Record<string, unknown>;
  const preview = toLinkPreview(r.preview);
  const raw = String(r.status ?? '');
  let status: LinkLookupStatus = raw === 'no_link' || raw === 'pending' || raw === 'ready' ? raw : 'none';
  if (status === 'ready' && !preview) status = 'none';
  return { status, url: typeof r.url === 'string' ? r.url : null, preview };
}

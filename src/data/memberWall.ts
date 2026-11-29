import { webAuthClient } from './webAuth';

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
  media: { thumb: string; alt: string | null }[];
}

const MEDIA_ORIGIN = 'https://media.unicali.app/';

function toPost(r: Record<string, unknown>): MemberPost {
  const media = Array.isArray(r.media) ? r.media : [];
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
    // Solo imágenes de nuestro propio almacenamiento (la CSP tampoco permite otras).
    media: media
      .map((m) => m as { thumb?: unknown; url?: unknown; alt?: unknown })
      .map((m) => ({ thumb: typeof m.thumb === 'string' ? m.thumb : typeof m.url === 'string' ? m.url : '', alt: typeof m.alt === 'string' ? m.alt : null }))
      .filter((m) => m.thumb.startsWith(MEDIA_ORIGIN))
      .slice(0, 4),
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

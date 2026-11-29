import { useEffect, useState } from 'react';
import { loadMemberFeed, setLike, type MemberPost } from '../../data/memberWall';
import { avatarTone, formatDateEs } from '../../lib/wallView';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';

const initial = (name: string) => (name.trim().charAt(0) || '·').toUpperCase();

/**
 * Muro completo para quien tiene cuenta (SPEC-0008 fase 4a). Mismo diseño de
 * borde a borde que el muro público. Si no es miembro o la base no responde,
 * muestra `fallback` (el muro público que pintó el servidor).
 */
export default function MemberTimeline({ universitySlug, fallback }: {
  universitySlug: string;
  fallback: React.ReactNode;
}) {
  const [posts, setPosts] = useState<MemberPost[] | null | 'loading'>('loading');
  const [more, setMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let alive = true;
    loadMemberFeed(universitySlug).then((p) => {
      if (!alive) return;
      setPosts(p);
      setMore(Boolean(p && p.length >= 20));
    });
    return () => { alive = false; };
  }, [universitySlug]);

  if (posts === 'loading' || posts === null) return <>{fallback}</>;

  const toggle = async (p: MemberPost) => {
    const next = !p.likedByMe;
    // Se ve al instante; si el servidor lo rechaza, se deshace.
    const apply = (liked: boolean) => (arr: MemberPost[]) =>
      arr.map((x) => (x.id === p.id ? { ...x, likedByMe: liked, likes: x.likes + (liked === x.likedByMe ? 0 : liked ? 1 : -1) } : x));
    setPosts((cur) => (Array.isArray(cur) ? apply(next)(cur) : cur));
    try {
      await setLike(p.id, next);
    } catch {
      setPosts((cur) => (Array.isArray(cur) ? apply(!next)(cur) : cur));
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    const extra = await loadMemberFeed(universitySlug, posts.length);
    setLoadingMore(false);
    if (!extra) return;
    setPosts((cur) => (Array.isArray(cur) ? [...cur, ...extra.filter((e) => !cur.some((c) => c.id === e.id))] : cur));
    setMore(extra.length >= 20);
  };

  return (
    <>
      <p className="wall-x__member kicker">Muro completo · solo para estudiantes</p>
      <ul className="timeline">
        {posts.map((p) => (
          <li key={p.id}>
            <article className="tweet tweet--member">
              {p.isAnonymous ? (
                <span className="tweet__avatar tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.mask} size={22} /></span>
              ) : (
                <span className={`tweet__avatar tweet__avatar--t${avatarTone(p.author)}`} aria-hidden="true">{initial(p.author)}</span>
              )}
              <span className="tweet__body">
                <span className="tweet__head">
                  <span className="tweet__author">{p.author}</span>
                  {p.career && !p.isAnonymous ? <span className="tweet__date">{p.career}</span> : null}
                  <span className="tweet__dot" aria-hidden="true">·</span>
                  <time className="tweet__date" dateTime={p.createdAt}>{formatDateEs(p.createdAt)}</time>
                </span>
                {/* Texto plano: React lo escapa. Nunca HTML de usuario. */}
                <span className="tweet__text tweet__text--full">{p.content}</span>
                {p.media.map((m) => (
                  <img key={m.thumb} className="tweet__media" src={m.thumb} alt={m.alt ?? ''} loading="lazy" />
                ))}
                <span className="tweet__meta">
                  <button type="button" className={`tweet__like${p.likedByMe ? ' is-on' : ''}`}
                          aria-pressed={p.likedByMe} onClick={() => toggle(p)}
                          aria-label={p.likedByMe ? 'Quitar me gusta' : 'Me gusta'}>
                    <Icon d={UI_PATHS.heart} size={17} />{p.likes}
                  </button>
                  <span className="tweet__stat"><Icon d={UI_PATHS.comment} size={17} />{p.comments}</span>
                </span>
              </span>
            </article>
          </li>
        ))}
      </ul>
      {more ? (
        <div className="wall-x__foot">
          <button type="button" className="chip" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Cargando…' : 'Ver más publicaciones'}
          </button>
        </div>
      ) : null}
    </>
  );
}

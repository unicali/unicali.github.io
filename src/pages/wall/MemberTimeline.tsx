import LinkPreviewCard from '../../ui/LinkPreviewCard';
import LinkifiedText from '../../ui/LinkifiedText';
import { useEffect, useState } from 'react';
import { deleteOwn, loadMemberFeed, loadWallIdentity, setLike, type MemberPost, type WallIdentity } from '../../data/memberWall';
import Composer from './Composer';
import PostMedia from '../../ui/PostMedia';
import CommentThread from './CommentThread';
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
  const [identity, setIdentity] = useState<WallIdentity | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadMemberFeed(universitySlug).then((p) => {
      if (!alive) return;
      setPosts(p);
      setMore(Boolean(p && p.length >= 20));
    });
    loadWallIdentity().then((i) => { if (alive) setIdentity(i && !i.isBanned ? i : null); }).catch(() => undefined);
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

  const refresh = async () => {
    const fresh = await loadMemberFeed(universitySlug);
    if (fresh) { setPosts(fresh); setMore(fresh.length >= 20); }
  };

  const removePost = async (p: MemberPost) => {
    if (!window.confirm('¿Borrar esta publicación? No se puede deshacer.')) return;
    try {
      await deleteOwn('posts', p.id);
      setPosts((cur) => (Array.isArray(cur) ? cur.filter((x) => x.id !== p.id) : cur));
    } catch { /* sigue visible: no se borró */ }
  };

  const bumpComments = (id: string, delta: number) =>
    setPosts((cur) => (Array.isArray(cur) ? cur.map((x) => (x.id === id ? { ...x, comments: Math.max(0, x.comments + delta) } : x)) : cur));

  const ownWall = identity?.universitySlug === universitySlug;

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
      {identity && ownWall ? <Composer identity={identity} onPosted={refresh} /> : null}
      {identity && !ownWall && identity.universitySlug ? (
        <p className="wall-x__guest">
          <span>Solo puedes publicar en el muro de tu universidad. Aquí sí puedes comentar.</span>
          <a className="chip chip--s chip--active" href={`/muro/${identity.universitySlug}`}>Ir a mi muro</a>
        </p>
      ) : null}
      <ul className="timeline">
        {posts.map((p) => (
          <li key={p.id}>
            <article className="tweet tweet--member">
              {p.isAnonymous ? (
                <span className="tweet__avatar tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.incognito} size={22} /></span>
              ) : (
                <span className={`tweet__avatar tweet__avatar--t${avatarTone(p.author)}`} aria-hidden="true">{initial(p.author)}</span>
              )}
              <span className="tweet__body">
                <span className="tweet__head">
                  <span className="tweet__author">{p.author}</span>
                  {p.career && !p.isAnonymous ? <span className="tweet__date">{p.career}</span> : null}
                  <span className="tweet__dot" aria-hidden="true">·</span>
                  <time className="tweet__date" dateTime={p.createdAt}>{formatDateEs(p.createdAt)}</time>
                  {p.isMine ? <button type="button" className="thread__delete" onClick={() => removePost(p)}>Borrar</button> : null}
                </span>
                {/* Texto plano: React lo escapa. Nunca HTML de usuario. */}
                <LinkifiedText className="tweet__text tweet__text--full" text={p.content} />
                <PostMedia items={p.media} />
                {p.linkPreview && p.media.length === 0 ? <LinkPreviewCard preview={p.linkPreview} /> : null}
                <span className="tweet__meta">
                  <button type="button" className={`tweet__like${p.likedByMe ? ' is-on' : ''}`}
                          aria-pressed={p.likedByMe} onClick={() => toggle(p)}
                          aria-label={p.likedByMe ? 'Quitar me gusta' : 'Me gusta'}>
                    <Icon d={UI_PATHS.heart} size={17} />{p.likes}
                  </button>
                  <button type="button" className={`tweet__like${open === p.id ? ' is-on' : ''}`}
                          aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}
                          aria-label={`Comentarios (${p.comments})`}>
                    <Icon d={UI_PATHS.comment} size={17} />{p.comments}
                  </button>
                </span>
                {open === p.id ? (
                  <CommentThread postId={p.id} identity={identity} onCountChange={(d) => bumpComments(p.id, d)} />
                ) : null}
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

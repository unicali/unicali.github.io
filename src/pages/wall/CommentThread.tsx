import LinkifiedText from '../../ui/LinkifiedText';
import { useEffect, useState } from 'react';
import {
  createComment, deleteOwn, loadComments, MAX_TEXT, WallWriteError,
  type MemberComment, type WallIdentity, type WallWriteProblem,
} from '../../data/memberWall';
import { avatarTone, formatDateEs } from '../../lib/wallView';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';
import { writeProblemText } from './wallCopy';

/** Hilo de comentarios de una publicación (se abre debajo, como en X). Texto plano: React lo escapa. */
export default function CommentThread({ postId, identity, onCountChange }: {
  postId: string;
  identity: WallIdentity | null;
  onCountChange: (delta: number) => void;
}) {
  const [items, setItems] = useState<MemberComment[] | null | 'loading'>('loading');
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<WallWriteProblem | null>(null);

  const reload = () => loadComments(postId).then(setItems);
  useEffect(() => {
    let alive = true;
    loadComments(postId).then((c) => { if (alive) setItems(c); });
    return () => { alive = false; };
  }, [postId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity || busy || !text.trim()) return;
    setBusy(true);
    setProblem(null);
    try {
      await createComment(postId, text, identity.nickname, anonymous);
      setText('');
      onCountChange(1);
      await reload();
    } catch (err) {
      setProblem(err instanceof WallWriteError ? err.problem : 'network');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: MemberComment) => {
    try {
      await deleteOwn('comments', c.id);
      onCountChange(-1);
      await reload();
    } catch {
      setProblem('network');
    }
  };

  return (
    <div className="thread">
      {items === 'loading' ? <p className="thread__state">Cargando comentarios…</p> : null}
      {items === null ? <p className="thread__state">No pudimos cargar los comentarios.</p> : null}
      {Array.isArray(items) && items.length === 0 ? <p className="thread__state">Sé el primero en comentar.</p> : null}
      {Array.isArray(items) && items.length ? (
        <ul className="thread__list">
          {items.map((c) => (
            <li key={c.id} className={`thread__item${c.isReply ? ' thread__item--reply' : ''}`}>
              {c.isAnonymous ? (
                <span className="tweet__avatar tweet__avatar--s tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.incognito} size={16} /></span>
              ) : (
                <span className={`tweet__avatar tweet__avatar--s tweet__avatar--t${avatarTone(c.author)}`} aria-hidden="true">{c.author.charAt(0).toUpperCase()}</span>
              )}
              <div className="thread__body">
                <span className="tweet__head">
                  <span className="tweet__author">{c.isAnonymous ? 'Anónimo' : c.author}</span>
                  <span className="tweet__dot" aria-hidden="true">·</span>
                  <time className="tweet__date" dateTime={c.createdAt}>{formatDateEs(c.createdAt)}</time>
                  {c.isMine ? <button type="button" className="thread__delete" onClick={() => remove(c)}>Borrar</button> : null}
                </span>
                <p className="thread__text"><LinkifiedText text={c.content} /></p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {identity ? (
        <form className="thread__form" onSubmit={send}>
          <label className="visually-hidden" htmlFor={`c-${postId}`}>Escribe un comentario</label>
          <textarea id={`c-${postId}`} className="composer__input thread__input" rows={1} value={text}
                    onChange={(e) => setText(e.target.value)} maxLength={MAX_TEXT + 200} placeholder="Escribe un comentario…" />
          <div className="composer__bar">
            <label className="composer__anon">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              <span>Anónimo</span>
            </label>
            <button type="submit" className="btn btn--primary btn--s" disabled={busy || !text.trim() || text.length > MAX_TEXT} aria-busy={busy}>
              {busy ? 'Enviando…' : 'Comentar'}
            </button>
          </div>
          {problem ? <p className="composer__error" role="alert">{writeProblemText(problem, 'comentar')}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

import { useState } from 'react';
import { createPost, MAX_TEXT, WallWriteError, type WallIdentity, type WallWriteProblem } from '../../data/memberWall';
import { avatarTone } from '../../lib/wallView';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';
import { writeProblemText } from './wallCopy';

/** «¿Qué está pasando en tu campus?» — publicar en el muro de la propia universidad. */
export default function Composer({ identity, onPosted }: { identity: WallIdentity; onPosted: () => void }) {
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<WallWriteProblem | null>(null);
  const left = MAX_TEXT - text.length;
  const canSend = text.trim().length > 0 && left >= 0 && !busy;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    setBusy(true);
    setProblem(null);
    try {
      await createPost(text, identity.nickname, anonymous);
      setText('');
      setAnonymous(false);
      onPosted();
    } catch (err) {
      setProblem(err instanceof WallWriteError ? err.problem : 'network');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="composer" onSubmit={send}>
      {anonymous ? (
        <span className="tweet__avatar tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.mask} size={22} /></span>
      ) : (
        <span className={`tweet__avatar tweet__avatar--t${avatarTone(identity.nickname)}`} aria-hidden="true">
          {identity.nickname.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="composer__body">
        <label className="visually-hidden" htmlFor="composer-text">Escribe tu publicación</label>
        <textarea id="composer-text" className="composer__input" value={text} rows={text ? 3 : 2}
                  onChange={(e) => setText(e.target.value)} maxLength={MAX_TEXT + 200}
                  placeholder={anonymous ? 'Escribe tu confesión…' : '¿Qué está pasando en tu campus?'} />
        {problem ? <p className="composer__error" role="alert">{writeProblemText(problem, 'publicar')}</p> : null}
        <div className="composer__bar">
          <label className="composer__anon">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            <span>Publicar como anónimo</span>
          </label>
          <span className={`composer__count${left < 0 ? ' is-over' : ''}`} aria-live="polite">
            {left < 200 ? left : ''}
          </span>
          <button type="submit" className="btn btn--primary btn--s" disabled={!canSend} aria-busy={busy}>
            {busy ? 'Publicando…' : 'Publicar'}
          </button>
        </div>
        {anonymous ? <p className="composer__hint">Nadie verá tu nombre. Las normas se aplican igual.</p> : null}
      </div>
    </form>
  );
}

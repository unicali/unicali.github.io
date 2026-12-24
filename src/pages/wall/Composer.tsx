import { useEffect, useRef, useState } from 'react';
import { createPost, MAX_TEXT, WallWriteError, type WallIdentity, type WallWriteProblem } from '../../data/memberWall';
import {
  MAX_PHOTOS, MediaError, prepareImage, prepareVideo, uploadMedia, type MediaProblem, type PreparedMedia,
} from '../../data/wallMedia';
import { avatarTone } from '../../lib/wallView';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';
import { mediaProblemText, writeProblemText } from './wallCopy';
import { useComposerLinkPreview } from './useComposerLinkPreview';
import LinkPreviewCard from '../../ui/LinkPreviewCard';

/** «¿Qué está pasando en tu campus?» — publicar (texto, hasta 4 fotos o 1 video) en el muro propio. */
export default function Composer({ identity, onPosted }: { identity: WallIdentity; onPosted: () => void }) {
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [media, setMedia] = useState<PreparedMedia[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<WallWriteProblem | null>(null);
  const [mediaProblem, setMediaProblem] = useState<MediaProblem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // SPEC-0014 F3: la tarjeta del primer enlace antes de publicar (sin fotos ni video, como en el muro).
  const link = useComposerLinkPreview(text);
  const left = MAX_TEXT - text.length;
  const hasVideo = media.some((m) => m.kind === 'video');
  const canAttach = !busy && !preparing && !hasVideo && media.length < MAX_PHOTOS;
  const canSend = text.trim().length > 0 && left >= 0 && !busy && !preparing;

  // Libera las vistas previas al quitar o al salir.
  useEffect(() => () => media.forEach((m) => URL.revokeObjectURL(m.previewUrl)), [media]);

  const attach = async (files: FileList | null) => {
    if (!files?.length) return;
    setMediaProblem(null);
    setPreparing(true);
    try {
      const list = [...files];
      const video = list.find((f) => f.type.startsWith('video/'));
      if (video) {
        if (media.length || list.length > 1) throw new MediaError('video_alone');
        setMedia([await prepareVideo(video)]);
      } else {
        const room = MAX_PHOTOS - media.length;
        if (list.length > room) setMediaProblem('too_many');
        const ready: PreparedMedia[] = [];
        for (const f of list.slice(0, room)) ready.push(await prepareImage(f));
        setMedia((cur) => [...cur, ...ready]);
      }
    } catch (err) {
      setMediaProblem(err instanceof MediaError ? err.problem : 'not_supported');
    } finally {
      setPreparing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = (k: number) => setMedia((cur) => cur.filter((_, i) => i !== k));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    setBusy(true);
    setProblem(null);
    setMediaProblem(null);
    try {
      const intents = media.length
        ? await uploadMedia(media, (d, t) => setProgress(`Subiendo ${Math.round((d / t) * 100)} %`))
        : [];
      setProgress(media.length ? 'Publicando…' : null);
      await createPost(text, identity.nickname, anonymous, intents, media.length === 0 && link.linkPreviewOff);
      setText('');
      setAnonymous(false);
      setMedia([]);
      onPosted();
    } catch (err) {
      if (err instanceof MediaError) setMediaProblem(err.problem);
      else setProblem(err instanceof WallWriteError ? err.problem : 'network');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <form className="composer" onSubmit={send}>
      {anonymous ? (
        <span className="tweet__avatar tweet__avatar--anon" aria-hidden="true"><Icon d={UI_PATHS.incognito} size={22} /></span>
      ) : (
        <span className={`tweet__avatar tweet__avatar--t${avatarTone(identity.nickname)}`} aria-hidden="true">
          {identity.nickname.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="composer__body">
        <label className="visually-hidden" htmlFor="composer-text">Escribe tu publicación</label>
        <textarea id="composer-text" className="composer__input" value={text} rows={text ? 3 : 2}
                  onChange={(e) => setText(e.target.value)} maxLength={MAX_TEXT + 200}
                  placeholder={anonymous ? 'Escribe sin tu nombre…' : '¿Qué está pasando en tu campus?'} />

        {media.length || preparing ? (
          <ul className="composer__media" aria-label="Archivos adjuntos">
            {media.map((m, k) => (
              <li key={m.previewUrl} className="composer__thumb">
                <img src={m.previewUrl} alt="" />
                {m.kind === 'video' ? <span className="composer__badge">Video</span> : null}
                <button type="button" className="composer__remove" onClick={() => remove(k)} disabled={busy}
                        aria-label={`Quitar ${m.kind === 'video' ? 'el video' : 'la foto'}`}>×</button>
              </li>
            ))}
            {preparing ? <li className="composer__thumb composer__thumb--busy"><span className="search__spinner" aria-hidden="true" /></li> : null}
          </ul>
        ) : null}

        {media.length === 0 && link.loading ? (
          <p className="composer__link-loading"><span className="search__spinner" aria-hidden="true" /> Cargando vista previa…</p>
        ) : null}
        {media.length === 0 && link.preview ? (
          <div className="composer__link">
            {/* Sin gesto: en el compositor se escribe, no se navega. */}
            <div inert><LinkPreviewCard preview={link.preview} /></div>
            <button type="button" className="composer__link-remove" onClick={link.dismiss} disabled={busy}
                    aria-label="Quitar vista previa" title="Quitar vista previa">×</button>
          </div>
        ) : null}

        {problem ? <p className="composer__error" role="alert">{writeProblemText(problem, 'publicar')}</p> : null}
        {mediaProblem ? <p className="composer__error" role="alert">{mediaProblemText(mediaProblem)}</p> : null}
        <div className="composer__bar">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,video/mp4" multiple hidden
                 onChange={(e) => attach(e.target.files)} />
          <button type="button" className="composer__tool" onClick={() => fileRef.current?.click()} disabled={!canAttach}
                  aria-label="Añadir fotos o un video" title="Fotos (hasta 4) o un video">
            <Icon d={UI_PATHS.image} size={20} />
          </button>
          <label className="composer__anon">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            <span>Publicar como anónimo</span>
          </label>
          <span className={`composer__count${left < 0 ? ' is-over' : ''}`} aria-live="polite">
            {progress ?? (left < 200 ? left : '')}
          </span>
          <button type="submit" className="btn btn--primary btn--s" disabled={!canSend} aria-busy={busy}>
            {busy ? 'Publicando…' : 'Publicar'}
          </button>
        </div>
        {anonymous ? <p className="composer__hint">Nadie verá tu nombre. Las fotos se publican sin datos de ubicación.</p> : null}
      </div>
    </form>
  );
}

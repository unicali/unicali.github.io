import type { WallMedia } from '../lib/wallData';

/** Fotos y videos de una publicación. Mismo marcado que postMediaHtml (api). */
export default function PostMedia({ items, compact = false }: { items: WallMedia[]; compact?: boolean }) {
  if (!items.length) return null;
  return (
    <div className={`post-media post-media--n${Math.min(items.length, 4)}${compact ? ' post-media--compact' : ''}`}>
      {items.map((m) =>
        m.kind === 'video' ? (
          m.url ? (
            <video key={m.thumb} className="post-media__item" controls playsInline preload="none" poster={m.thumb} src={m.url}
                   onClick={(e) => e.stopPropagation()} />
          ) : (
            <div key={m.thumb} className="post-media__item post-media__gone">Este video ya no está disponible</div>
          )
        ) : (
          <img key={m.thumb} className="post-media__item" src={compact ? m.thumb : (m.url ?? m.thumb)} alt={m.alt ?? ''}
               loading="lazy" width={m.width ?? undefined} height={m.height ?? undefined} />
        ),
      )}
    </div>
  );
}

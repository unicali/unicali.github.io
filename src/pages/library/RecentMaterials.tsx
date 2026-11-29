import { useState } from 'react';
import { listRecent } from '../../data/recentlyViewed';
import { kindLabel } from '../../lib/libraryText';
import { kindGlyph, kindPath } from '../../lib/icons';
import Icon from '../../ui/Icon';

/** «Visto recientemente» (solo este equipo). No se pinta si no hay nada. */
export default function RecentMaterials({ title = 'Visto recientemente', limit = 4 }: { title?: string; limit?: number }) {
  const [items] = useState(() => listRecent().slice(0, limit));
  if (!items.length) return null;
  return (
    <section className="recent">
      <h2>{title}</h2>
      <ul className="file-list">
        {items.map((r) => {
          const g = kindGlyph(r.kind);
          return (
            <li key={r.path} className="file-row">
              <span className={`file-glyph file-glyph--${g}`}><Icon d={kindPath(g)} /></span>
              <span className="file-row__body">
                <a className="file-row__title" href={r.path}>{r.title}</a>
                <span className="file-row__meta">{[kindLabel(r.kind), r.course].filter(Boolean).join(' · ')}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

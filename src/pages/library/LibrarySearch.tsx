import { useEffect, useState } from 'react';
import { cleanLibraryQuery, hitMeta, LIBRARY_SEARCH_MIN, type LibraryHit } from '../../usecases/SearchLibrary';
import { kindGlyph, kindPath, UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';

/**
 * Buscador dentro de la biblioteca de una universidad (CAMBIO-0069). Mientras
 * no se escribe, la página muestra lo que pintó el servidor («Lo más
 * descargado»); al escribir, los resultados la reemplazan. Debounce + Abort:
 * una respuesta lenta nunca pisa a una más reciente.
 */
export default function LibrarySearch({ universitySlug, onActive }: {
  universitySlug: string;
  onActive: (active: boolean) => void;
}) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<LibraryHit[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const query = cleanLibraryQuery(q);
  const active = query.length >= LIBRARY_SEARCH_MIN;

  useEffect(() => { onActive(active); }, [active, onActive]);

  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setState('loading');
      try {
        const res = await fetch(`/api/library-search?uni=${encodeURIComponent(universitySlug)}&q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { results?: LibraryHit[] };
        setHits(Array.isArray(body.results) ? body.results : []);
        setState('done');
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setState('error');
      }
    }, 220);
    return () => { ctrl.abort(); window.clearTimeout(timer); };
  }, [active, query, universitySlug]);

  return (
    <div className="library-search">
      <div className="search search--hero" role="search">
        <div className="search__field">
          <Icon d={UI_PATHS.search} size={18} />
          <input className="search__input" type="search" value={q} onChange={(e) => setQ(e.target.value)}
                 aria-label="Buscar en la biblioteca" placeholder="Busca un curso, examen o tema…" maxLength={80}
                 enterKeyHint="search" />
          {state === 'loading' && active ? <span className="search__spinner" aria-hidden="true" /> : null}
        </div>
      </div>
      {active ? (
        <section aria-live="polite">
          <h2>Resultados para «{query}»</h2>
          {state === 'error' ? <p className="library__note">No pudimos buscar ahora. Inténtalo en un momento.</p> : null}
          {state === 'done' && !hits.length ? (
            <p className="library__note">No encontramos materiales con esas palabras. Prueba con el nombre del curso.</p>
          ) : null}
          <ul className="file-list">
            {hits.map((h) => {
              const g = kindGlyph(h.kind);
              return (
                <li key={h.path} className="file-row">
                  <span className={`file-glyph file-glyph--${g}`}><Icon d={kindPath(g)} /></span>
                  <span className="file-row__body">
                    <a className="file-row__title" href={h.path}>{h.title}</a>
                    <span className="file-row__meta">{hitMeta(h)}</span>
                  </span>
                  <span className="file-row__dl">{h.downloads}<small> descargas</small></span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

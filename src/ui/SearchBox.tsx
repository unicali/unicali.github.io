import { useEffect, useId, useRef, useState } from 'react';
import { cleanQuery, KIND_LABEL, SEARCH_MIN, type SearchResult } from '../usecases/SearchCurriculum';

/**
 * Buscador de mallas: universidades, carreras y cursos desde un solo cuadro.
 *
 * Patrón WAI-ARIA "combobox con listbox": el foco se queda en el input y la
 * opción activa se anuncia con aria-activedescendant. Flechas/Enter/Escape.
 * Red: debounce de 180 ms + AbortController (una respuesta lenta nunca pisa a
 * una más reciente). Los datos vienen de /api/search, cacheado en el CDN.
 */
export default function SearchBox({
  variant = 'hero',
  autoFocus = false,
  onNavigate,
}: {
  variant?: 'hero' | 'palette';
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Con menos de 2 caracteres no hay búsqueda: se DERIVA en el render en vez de
  // vaciar el estado dentro del efecto (eso dispara renders en cascada).
  const tooShort = cleanQuery(q).length < SEARCH_MIN;

  useEffect(() => {
    const query = cleanQuery(q);
    if (query.length < SEARCH_MIN) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setState('loading');
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { results?: SearchResult[] };
        setResults(Array.isArray(body.results) ? body.results : []);
        setActive(-1);
        setState('done');
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setState('error');
      }
    }, 180);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [q]);

  const go = (r: SearchResult) => {
    onNavigate?.();
    // Navegación completa: cada nivel de /malla lo renderiza una función.
    window.location.assign(r.path);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === 'Enter') {
      const target = shown[active >= 0 ? active : 0];
      if (target) {
        e.preventDefault();
        go(target);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  const expanded = open && !tooShort;
  const shown = tooShort ? [] : results;
  // Agrupado por tipo manteniendo el orden de relevancia del servidor.
  const groups = (['university', 'program', 'course'] as const)
    .map((kind) => ({ kind, items: shown.map((r, i) => ({ r, i })).filter((x) => x.r.kind === kind) }))
    .filter((g) => g.items.length);

  return (
    <div className={`search search--${variant}`} role="search">
      <div className="search__field">
        <svg className="search__icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          className="search__input"
          type="search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-label="Buscar universidad, carrera o curso"
          placeholder="Busca tu carrera o un curso: «sistemas», «cálculo 2», «UCSM»…"
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
        />
        {state === 'loading' && !tooShort ? <span className="search__spinner" aria-hidden="true" /> : null}
      </div>

      {expanded ? (
        <div className="search__panel">
          <ul id={listId} role="listbox" aria-label="Resultados" className="search__list">
            {groups.map((g) => (
              <li key={g.kind} role="presentation">
                <p className="kicker search__group">{KIND_LABEL[g.kind]}</p>
                <ul role="presentation" className="search__items">
                  {g.items.map(({ r, i }) => (
                    <li
                      key={`${r.path}-${i}`}
                      id={`${id}-opt-${i}`}
                      role="option"
                      aria-selected={i === active}
                      className="search__option"
                      onMouseDown={(e) => { e.preventDefault(); go(r); }}
                      onMouseEnter={() => setActive(i)}
                    >
                      {r.logo ? <img className="uni-logo uni-logo--s" src={r.logo} alt="" width={22} height={22} /> : <span className="search__dot" aria-hidden="true" />}
                      <span className="search__text">
                        <span className="search__title">{r.title}</span>
                        <span className="search__sub">{r.subtitle}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {state === 'done' && !results.length ? (
            <p className="search__empty">Sin resultados para «{cleanQuery(q)}». Prueba con el nombre de la carrera o del curso.</p>
          ) : null}
          {state === 'error' ? <p className="search__empty">No pudimos buscar ahora. Inténtalo en unos segundos.</p> : null}
          <p className="search__status" aria-live="polite">
            {state === 'done' ? `${results.length} resultados` : ''}
          </p>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useState } from 'react';
import SearchBox from './SearchBox';
import { OPEN_SEARCH_EVENT, openSearch } from './searchEvents';

/**
 * Paleta de búsqueda global: UNA sola instancia (la monta AppShell) que escucha
 * ⌘K / Ctrl+K y "/". Los botones (SearchButton) solo le piden abrirse con un
 * evento: así puede haber botón en la barra lateral y en la cabecera móvil sin
 * registrar el atajo dos veces (abriría y cerraría a la vez).
 * Diálogo modal (role=dialog, aria-modal); Escape o clic fuera lo cierran.
 */
export function SearchButton({ variant }: { variant: 'row' | 'icon' }) {
  return (
    <button type="button" className={`nav-search nav-search--${variant}`} onClick={openSearch}
            aria-label="Buscar mallas y cursos (Ctrl+K)">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {variant === 'row' ? <><span className="nav-search__label">Buscar</span><kbd className="nav-search__kbd">Ctrl K</kbd></> : null}
    </button>
  );
}

export default function SearchPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);

  return open ? (
    <div className="palette" role="dialog" aria-modal="true" aria-label="Buscar" onMouseDown={() => setOpen(false)}>
      <div className="palette__box" onMouseDown={(e) => e.stopPropagation()}>
        <SearchBox variant="palette" autoFocus onNavigate={() => setOpen(false)} />
        <p className="palette__hint kicker">Enter para abrir · Esc para cerrar</p>
      </div>
    </div>
  ) : null;
}

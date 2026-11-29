import { useEffect, useState } from 'react';
import SearchBox from './SearchBox';

/**
 * Paleta de búsqueda global: botón en la barra + atajos ⌘K / Ctrl+K y "/".
 * Diálogo modal (role=dialog, aria-modal); Escape o clic fuera lo cierran.
 * "/" solo abre si el foco no está en un campo de texto (no roba lo que se escribe).
 */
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
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);

  return (
    <>
      <button type="button" className="nav-search" onClick={() => setOpen(true)} aria-label="Buscar mallas y cursos (Ctrl+K)">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span className="nav-search__label">Buscar</span>
        <kbd className="nav-search__kbd">Ctrl K</kbd>
      </button>
      {open ? (
        <div className="palette" role="dialog" aria-modal="true" aria-label="Buscar" onMouseDown={() => setOpen(false)}>
          <div className="palette__box" onMouseDown={(e) => e.stopPropagation()}>
            <SearchBox variant="palette" autoFocus onNavigate={() => setOpen(false)} />
            <p className="palette__hint kicker">Enter para abrir · Esc para cerrar</p>
          </div>
        </div>
      ) : null}
    </>
  );
}

import { useEffect, useId, useRef, useState } from 'react';
import type { BoardPeriod, RankingMetric } from '../../domain/Ranking';

/**
 * Barra de filtros del Ranking (CAMBIO-0080), al estilo de los tableros de Binance:
 * cada filtro es un chip con su valor a la vista («Semestre · 2025-B ▾») que abre
 * una lista; la métrica es un segmentado; «Restablecer» aparece solo cuando algo
 * difiere del estado por defecto. En móvil la lista es una hoja inferior; en
 * escritorio, un menú bajo el chip.
 */
export function RankingFilterBar({
  periods, current, period, metric, onPeriod, onMetric, onReset,
}: {
  periods: BoardPeriod[];
  current: string | null;
  period: string | null;
  metric: RankingMetric;
  onPeriod: (p: string | null) => void;
  onMetric: (m: RankingMetric) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const shown = period ?? current;
  const isDefault = period == null && metric === 'semester';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onClick = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  return (
    <div className="rk-filters" ref={wrap}>
      {periods.length > 1 ? (
        <div className="rk-filter">
          <button type="button" className={`rk-chip rk-chip--drop${period ? ' is-set' : ''}`} aria-haspopup="listbox"
            aria-expanded={open} aria-controls={listId} onClick={() => setOpen((v) => !v)}>
            Semestre · {shown ?? '—'}
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
          {open ? (
            <>
              <div className="rk-sheet-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
              <ul className="rk-sheet" id={listId} role="listbox" aria-label="Semestre">
                <li className="rk-sheet__title" aria-hidden="true">Semestre</li>
                {periods.map((p) => {
                  const selected = p.period === shown;
                  return (
                    <li key={p.period} role="option" aria-selected={selected}>
                      <button type="button" className={`rk-sheet__opt${selected ? ' is-selected' : ''}`}
                        onClick={() => { onPeriod(p.period === current ? null : p.period); setOpen(false); }}>
                        <span>{p.period}</span>
                        {!p.closed ? <small>en curso</small> : <small>libreta oficial</small>}
                        {selected ? <span className="rk-sheet__check" aria-hidden="true">✓</span> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="rk-seg" role="tablist" aria-label="Métrica">
        {(['semester', 'cumulative'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={metric === m}
            className={`rk-seg__opt${metric === m ? ' is-active' : ''}`} onClick={() => onMetric(m)}>
            {m === 'semester' ? 'Semestre' : 'Acumulado'}
          </button>
        ))}
      </div>

      {!isDefault ? (
        <button type="button" className="rk-reset" onClick={onReset}>Restablecer</button>
      ) : null}
    </div>
  );
}

import { aliasAvatar, type RankingRow } from '../../domain/Ranking';

/**
 * Piezas del módulo Ranking (diseño «STATICS» de Claude Design, adaptado):
 * la identidad es SIEMPRE el alias. Nada de nombres, códigos ni fotos: el
 * avatar son las iniciales del alias, y «Anónimo» lleva una máscara neutra.
 */

import { fmt } from './format';

export function AliasAvatar({ alias, size = 34, ring = false }: { alias: string; size?: number; ring?: boolean }) {
  const anon = alias === 'Anónimo';
  const { initials, hue } = aliasAvatar(alias);
  return (
    <span
      className={`rk-avatar${anon ? ' is-anon' : ''}${ring ? ' has-ring' : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.36, ['--hue' as string]: hue }}
      aria-hidden="true"
    >
      {anon ? (
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24"><path d="M4 7c2.5-1.5 5.2-2 8-2s5.5.5 8 2c0 6-3 10-8 12C7 17 4 13 4 7zM8.5 11h2M13.5 11h2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
      ) : initials}
    </span>
  );
}

/** null = sin comparación (sin corte anterior, bajo quórum o un tercero sin alias): hueco, no «—». */
export function Delta({ value }: { value: number | null }) {
  if (value == null) return <span className="rk-delta is-none" aria-hidden="true" />;
  if (value === 0) return <span className="rk-delta is-flat" aria-label="mismo puesto">—</span>;
  const up = value > 0;
  return (
    <span className={`rk-delta ${up ? 'is-up' : 'is-down'}`} aria-label={`${up ? 'subió' : 'bajó'} ${Math.abs(value)}`}>
      {up ? '▲' : '▼'}{Math.abs(value)}
    </span>
  );
}

export function Podium({ rows }: { rows: RankingRow[] }) {
  const [a, b, c] = rows;
  const block = (r: RankingRow | undefined, h: number, medal: string, big = false) =>
    r ? (
      <div className={`rk-podium__col${r.isMe ? ' is-me' : ''}`}>
        <div className="rk-podium__who">
          <AliasAvatar alias={r.alias} size={big ? 64 : 52} ring />
          <span className={`rk-podium__medal rk-podium__medal--${medal}`}>{r.rank}</span>
        </div>
        <div className="rk-podium__alias">{r.isMe ? 'Tú' : r.alias}</div>
        <div className="rk-podium__base" style={{ height: h }}>
          <span className={`rk-num${big ? ' rk-num--l' : ''}`}>{fmt(r.average)}</span>
          <span className="rk-podium__lbl">promedio</span>
        </div>
      </div>
    ) : <div className="rk-podium__col" />;
  return (
    <div className="rk-podium" aria-label="Los tres primeros puestos">
      {block(b, 88, 'silver')}
      {block(a, 118, 'gold', true)}
      {block(c, 72, 'bronze')}
    </div>
  );
}

export function RankRow({ r }: { r: RankingRow }) {
  return (
    <li className={`rk-row${r.isMe ? ' is-me' : ''}`}>
      <span className="rk-row__pos">{r.rank != null ? String(r.rank).padStart(2, '0') : '—'}</span>
      <AliasAvatar alias={r.alias} size={32} />
      <span className="rk-row__alias">{r.isMe ? `Tú · ${r.alias}` : r.alias}</span>
      <Delta value={r.delta} />
      <span className="rk-num rk-row__avg">{fmt(r.average)}</span>
    </li>
  );
}

/** Medidor de casillas: muestra el avance sin decir el umbral. */
export function Meter({ filled, slots, light = false }: { filled: number; slots: number; light?: boolean }) {
  return (
    <div className={`rk-meter${light ? ' is-light' : ''}`} aria-hidden="true">
      {Array.from({ length: slots }, (_, i) => <span key={i} className={i < filled ? 'on' : ''} />)}
    </div>
  );
}

export function Donut({ value, max = 20, size = 96, thickness = 10, color = 'var(--action)', label, sub }: {
  value: number | null; max?: number; size?: number; thickness?: number; color?: string; label?: string; sub?: string;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : Math.max(0, Math.min(1, value / max));
  return (
    <div className="rk-donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={thickness} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="rk-donut__in">
        <span className="rk-num" style={{ fontSize: size * 0.3 }}>{label ?? fmt(value)}</span>
        {sub ? <span className="rk-donut__sub">{sub}</span> : null}
      </div>
    </div>
  );
}

export function Bar({ value, max = 20, color = 'var(--action)', marker }: { value: number | null; max?: number; color?: string; marker?: number | null }) {
  return (
    <div className="rk-bar">
      <span style={{ width: `${value == null ? 0 : Math.min(100, (value / max) * 100)}%`, background: color }} />
      {marker != null ? <i style={{ left: `${Math.min(100, (marker / max) * 100)}%` }} title="Promedio del grupo" /> : null}
    </div>
  );
}

export function LineChart({ points, min = 10, max = 20 }: { points: { label: string; value: number; current?: boolean }[]; min?: number; max?: number }) {
  if (points.length < 2) return null;
  const W = 340, H = 130, P = 14;
  const lo = Math.min(min, ...points.map((p) => Math.floor(p.value) - 1));
  const hi = Math.max(lo + 4, Math.min(max, Math.ceil(Math.max(...points.map((p) => p.value))) + 1));
  const xy = points.map((p, i) => [P + (i / (points.length - 1)) * (W - 2 * P), H - P - ((p.value - lo) / (hi - lo)) * (H - 2 * P)]);
  const path = xy.reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p[0]} ${p[1]}`;
    const q = arr[i - 1];
    const mx = (q[0] + p[0]) / 2;
    return `${acc} C ${mx} ${q[1]}, ${mx} ${p[1]}, ${p[0]} ${p[1]}`;
  }, '');
  const area = `${path} L ${xy[xy.length - 1][0]} ${H} L ${xy[0][0]} ${H} Z`;
  const grid = [];
  for (let v = Math.ceil(lo); v <= hi; v += 2) grid.push(v);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="rk-line" role="img" aria-label="Evolución del promedio por semestre">
      {grid.map((v) => {
        const y = H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
        return (
          <g key={v}>
            <line x1={0} y1={y} x2={W} y2={y} className="rk-line__grid" />
            <text x={2} y={y - 3} className="rk-line__tick">{v}</text>
          </g>
        );
      })}
      <path d={area} className="rk-line__area" />
      <path d={path} className="rk-line__stroke" />
      {xy.map((p, i) => (
        <g key={points[i].label}>
          <circle cx={p[0]} cy={p[1]} r={points[i].current ? 5.5 : 3.5} className={`rk-line__dot${points[i].current ? ' is-current' : ''}`} />
          {points[i].current ? <text x={p[0]} y={p[1] - 12} textAnchor="middle" className="rk-line__val">{points[i].value.toFixed(2)}</text> : null}
        </g>
      ))}
    </svg>
  );
}

export function Distribution({ buckets, mine }: { buckets: { floor: number; count: number }[]; mine: number | null }) {
  if (!buckets.length) return null;
  const lo = Math.min(...buckets.map((b) => b.floor));
  const hi = Math.max(...buckets.map((b) => b.floor), mine != null ? Math.floor(mine) : 0);
  const series = Array.from({ length: hi - lo + 1 }, (_, i) => ({ floor: lo + i, count: buckets.find((b) => b.floor === lo + i)?.count ?? 0 }));
  const top = Math.max(1, ...series.map((s) => s.count));
  return (
    <div className="rk-dist" role="img" aria-label="Distribución de promedios de tu cohorte">
      <div className="rk-dist__bars">
        {series.map((s) => {
          const me = mine != null && Math.floor(mine) === s.floor;
          return (
            <div key={s.floor} className={`rk-dist__col${me ? ' is-me' : ''}`}>
              <span className="rk-dist__n">{s.count || ''}</span>
              <span className="rk-dist__bar" style={{ height: `${(s.count / top) * 100}%` }}>{me ? <em>TÚ</em> : null}</span>
              <span className="rk-dist__x">{s.floor}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Skeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="rk-skel" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => <span key={i} />)}
    </div>
  );
}

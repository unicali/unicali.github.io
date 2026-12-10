import { useEffect, useState } from 'react';
import {
  tierCounts, tierOf, TIERS, titleCaseEs, weightedAverage,
  type Histogram, type HistoryPoint, type MyCourse, type RankingRow, type SectionRanking,
} from '../../domain/Ranking';
import { Bar, Distribution, Donut, LineChart, RankRow, Skeleton } from './parts';
import { COURSE_COLORS, fmt } from './format';

/* Vistas del módulo Ranking. Lo PROPIO (cursos, evaluaciones, histórico) viene
 * de funciones que solo devuelven la fila de auth.uid(); lo de los demás llega
 * agregado o con alias, y siempre con quórum. */

const initials = (name: string) =>
  titleCaseEs(name).split(' ').filter((w) => w.length > 2 || /^[IVX]+$/.test(w)).map((w) => w[0]).slice(0, 2).join('');

/* ── Mis cursos ─────────────────────────────────────────────────────────── */

export function CoursesView({ period, onOpen }: { period: string | null; onOpen: (i: number) => void }) {
  const [courses, setCourses] = useState<MyCourse[] | null>(null);
  const [sections, setSections] = useState<Record<number, SectionRanking | null>>({});

  useEffect(() => {
    let alive = true;
    import('../../data/memberRanking').then(async (m) => {
      const list = await m.loadMyCourses(period).catch(() => []);
      if (!alive) return;
      setCourses(list);
      // Una petición por curso (son 5–8): el puesto de cada sección con su propio quórum.
      list.forEach((c, i) => {
        m.loadSectionRanking(c, period, 5).then((s) => alive && setSections((p) => ({ ...p, [i]: s }))).catch(() => {});
      });
    });
    return () => { alive = false; };
  }, [period]);

  if (!courses) return <Skeleton rows={5} />;
  if (!courses.length) {
    return <section className="rk-card rk-empty"><p>Aún no hay cursos de este semestre. Actualiza tus notas en la app.</p></section>;
  }
  const avg = weightedAverage(courses);
  const credits = courses.reduce((a, c) => a + (c.credits ?? 0), 0);
  const graded = courses.filter((c) => c.grade != null);
  const passing = graded.filter((c) => (c.grade ?? 0) >= 10.5).length;
  const atRisk = graded.length - passing;

  return (
    <>
      <section className="rk-card rk-summary">
        <Donut value={avg} size={92} thickness={9} />
        <div>
          <p className="rk-kicker">Promedio ponderado del semestre</p>
          <p className="rk-summary__line">{courses.length} cursos{credits ? ` · ${credits} créditos` : ''}</p>
          <p className="rk-summary__pills">
            {passing ? <span className="rk-pill">{passing} aprobando</span> : null}
            {atRisk ? <span className="rk-pill rk-pill--soft">{atRisk} en riesgo</span> : null}
          </p>
        </div>
      </section>

      <p className="rk-section-head"><span>Por curso</span><span>Tu puesto en tu grupo</span></p>
      <ul className="rk-courses">
        {courses.map((c, i) => {
          const s = sections[i];
          const color = COURSE_COLORS[i % COURSE_COLORS.length];
          return (
            <li key={`${c.name}-${c.group}`}>
              <button type="button" className="rk-card rk-course" onClick={() => onOpen(i)} style={{ ['--c' as string]: color }}>
                <span className="rk-course__mark">{initials(c.name)}</span>
                <span className="rk-course__main">
                  <span className="rk-course__name">{titleCaseEs(c.name)}</span>
                  <span className="rk-course__meta">Grupo {c.group ?? '—'}{c.credits ? ` · ${c.credits} cr` : ''}{c.closed ? ' · cerrado' : ` · ${Math.round(c.gradedWeight)} % evaluado`}</span>
                </span>
                <span className="rk-num rk-course__grade">{c.grade == null ? '—' : c.grade.toFixed(1)}</span>
                <span className="rk-course__bar">
                  <Bar value={c.grade} color={color} marker={s?.average} />
                  <span className="rk-course__rank">
                    {s === undefined ? '…' : s?.open && s.rank ? `#${s.rank} de ${s.total}` : 'Aún sin ranking'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="rk-foot">La marca sobre cada barra es el promedio de tu grupo.</p>
    </>
  );
}

/* ── Detalle de un curso ────────────────────────────────────────────────── */

export function CourseDetailView({ period, index, onBack }: { period: string | null; index: number; onBack: () => void }) {
  const [course, setCourse] = useState<MyCourse | null | undefined>(undefined);
  const [section, setSection] = useState<SectionRanking | null | undefined>(undefined);
  const color = COURSE_COLORS[index % COURSE_COLORS.length];

  useEffect(() => {
    let alive = true;
    import('../../data/memberRanking').then(async (m) => {
      const list = await m.loadMyCourses(period).catch(() => []);
      const c = list[index] ?? null;
      if (!alive) return;
      setCourse(c);
      if (c) setSection(await m.loadSectionRanking(c, period, 30).catch(() => null));
    });
    return () => { alive = false; };
  }, [period, index]);

  if (course === undefined) return <Skeleton rows={5} />;
  if (!course) return <section className="rk-card rk-empty"><p>No encontramos ese curso.</p><button className="btn btn--ghost" onClick={onBack}>Volver a mis cursos</button></section>;

  const diff = section?.open && section.average != null && course.grade != null ? course.grade - section.average : null;
  const meRow: RankingRow | undefined = section?.rows.find((r) => r.isMe);

  return (
    <>
      <section className="rk-band rk-band--course" style={{ ['--c' as string]: color }}>
        <button type="button" className="rk-back" onClick={onBack} aria-label="Volver a mis cursos">
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <p className="rk-kicker rk-kicker--light">Grupo {course.group ?? '—'}{course.credits ? ` · ${course.credits} créditos` : ''}</p>
        <h2 className="rk-band__title">{titleCaseEs(course.name)}</h2>
        <div className="rk-band__row">
          <div>
            <p className="rk-kicker rk-kicker--light">Tu nota actual</p>
            <span className="rk-num rk-num--xl">{fmt(course.grade)}</span>
            <p className="rk-band__sub">{course.closed ? 'Curso cerrado' : `${Math.round(course.gradedWeight)} % evaluado`}</p>
          </div>
          {section?.open && section.rank ? <span className="rk-chip-light">#{section.rank} de {section.total}</span> : null}
        </div>
      </section>

      {course.evaluations.length ? (
        <section className="rk-card">
          <p className="rk-kicker">Evaluaciones</p>
          <ul className="rk-evals">
            {course.evaluations.map((e, i) => (
              <li key={`${e.name}-${i}`}>
                <span className="rk-evals__w" style={{ ['--c' as string]: color }}>{Math.round(e.weight)}%</span>
                <span className="rk-evals__name">{titleCaseEs(e.name)}</span>
                <span className="rk-num rk-evals__score">{e.score == null ? <em>Pendiente</em> : e.score.toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rk-card">
        <p className="rk-kicker">Ranking de tu grupo</p>
        {section === undefined ? <Skeleton rows={3} /> : !section ? (
          <p className="rk-muted">No pudimos cargar el ranking del grupo.</p>
        ) : !section.open ? (
          <p className="rk-muted">
            {section.access === 'stale'
              ? 'Hay una evaluación nueva en tu grupo: actualiza tus notas en la app para volver a aparecer.'
              : section.missing > 0
                ? `${section.missing === 1 ? 'Falta 1 compañero' : `Faltan ${section.missing} compañeros`} de tu grupo para activarlo.`
                : 'El ranking de este grupo aún no está activo.'}
          </p>
        ) : (
          <>
            <div className="rk-mini">
              <div><span className="rk-num rk-num--m" style={{ color }}>#{section.rank ?? '—'}</span><span>de {section.total}</span></div>
              <div><span className="rk-num rk-num--m">{fmt(section.average)}</span><span>promedio del grupo</span></div>
              <div><span className="rk-num rk-num--m">{diff == null ? '—' : `${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(2)}`}</span><span>tu diferencia</span></div>
            </div>
            <ol className="rk-list">
              {section.rows.map((r, i) => <RankRow key={`${r.rank}-${i}`} r={r} />)}
              {!meRow && section.rank ? <RankRow r={{ rank: section.rank, alias: 'Tú', average: course.grade ?? 0, delta: null, isMe: true }} /> : null}
            </ol>
          </>
        )}
      </section>
    </>
  );
}

/* ── Niveles ────────────────────────────────────────────────────────────── */

const TIER_COLOR: Record<string, string> = {
  sobresaliente: 'var(--action)', notable: '#b8893a', aprobado: '#5b7a52', desaprobado: '#8a4a3a',
};

export function LevelsView({ period, myAverage }: { period: string | null; myAverage: number | null }) {
  const [hist, setHist] = useState<Histogram | null | undefined>(undefined);
  // Sin puesto aún (cohorte en formación): el nivel sale de TU promedio parcial, dato propio.
  const [own, setOwn] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    import('../../data/memberRanking').then(async (m) => {
      const h = await m.loadHistogram(period).catch(() => null);
      if (alive) setHist(h);
      if (myAverage == null) {
        const avg = weightedAverage(await m.loadMyCourses(period).catch(() => []));
        if (alive) setOwn(avg);
      }
    });
    return () => { alive = false; };
  }, [period, myAverage]);

  if (hist === undefined) return <Skeleton rows={5} />;
  const avgShown = myAverage ?? own;
  const tier = avgShown != null ? tierOf(avgShown) : null;
  const next = tier ? TIERS[TIERS.indexOf(tier) - 1] : undefined;
  const counts = hist ? tierCounts(hist) : null;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      {tier && avgShown != null ? (
        <section className="rk-tier" style={{ ['--c' as string]: TIER_COLOR[tier.id] }}>
          <p className="rk-kicker rk-kicker--light">Tu nivel este semestre</p>
          <h2 className="rk-tier__name">{tier.label}</h2>
          <p className="rk-tier__range">{tier.from.toFixed(0)} – {Math.floor(tier.to)}.99 · {myAverage != null ? 'tu promedio' : 'tu promedio parcial'} {avgShown.toFixed(2)}</p>
          {next ? (
            <>
              <div className="rk-tier__track"><span style={{ width: `${Math.min(100, ((avgShown - tier.from) / (next.from - tier.from)) * 100)}%` }} /></div>
              <p className="rk-tier__hint">Te faltan <strong>{(next.from - avgShown).toFixed(2)} puntos</strong> para {next.label}.</p>
            </>
          ) : <p className="rk-tier__hint">Estás en el nivel más alto.</p>}
        </section>
      ) : null}

      <section className="rk-card">
        <p className="rk-kicker">Escalafón de tu cohorte</p>
        {!hist || !hist.open || !counts ? (
          <p className="rk-muted">Cuando tu promoción se active verás cuántos compañeros hay en cada nivel.</p>
        ) : (
          <ul className="rk-tiers">
            {TIERS.map((t) => {
              const n = counts[t.id];
              const pct = total ? (n / total) * 100 : 0;
              return (
                <li key={t.id} className={tier?.id === t.id ? 'is-me' : ''} style={{ ['--c' as string]: TIER_COLOR[t.id] }}>
                  <span className="rk-tiers__gem" aria-hidden="true" />
                  <span className="rk-tiers__label">{t.label}{tier?.id === t.id ? <span className="rk-pill">Tú</span> : null}
                    <small>{t.from.toFixed(0)} – {Math.floor(t.to)}.99 · {n} {n === 1 ? 'estudiante' : 'estudiantes'}</small>
                  </span>
                  <span className="rk-num rk-tiers__pct">{pct.toFixed(0)}%</span>
                  <span className="rk-tiers__bar"><Bar value={pct} max={100} color={TIER_COLOR[t.id]} /></span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {hist && hist.open ? (
        <section className="rk-card">
          <p className="rk-kicker">Distribución de promedios</p>
          <Distribution buckets={hist.buckets} mine={avgShown} />
          <p className="rk-foot">Promedio de la cohorte: {fmt(hist.average)} · {hist.size} estudiantes</p>
        </section>
      ) : null}
    </>
  );
}

/* ── Histórico ──────────────────────────────────────────────────────────── */

export function HistoryView() {
  const [points, setPoints] = useState<HistoryPoint[] | null>(null);
  useEffect(() => {
    let alive = true;
    import('../../data/memberRanking').then((m) => m.loadHistory()).then((h) => alive && setPoints(h)).catch(() => alive && setPoints([]));
    return () => { alive = false; };
  }, []);

  if (!points) return <Skeleton rows={5} />;
  if (!points.length) {
    return <section className="rk-card rk-empty"><p>Tu histórico aparece cuando sincronizas tu libreta en la app.</p></section>;
  }
  const closed = points.filter((p) => !p.inProgress);
  const first = closed[0] ?? points[0];
  const last = closed[closed.length - 1] ?? points[points.length - 1];
  const change = last.average - first.average;

  return (
    <>
      <section className="rk-card">
        <p className="rk-kicker">{closed.length} {closed.length === 1 ? 'semestre cerrado' : 'semestres cerrados'}</p>
        <div className="rk-hist-head">
          <span className="rk-num rk-num--xl">{last.average.toFixed(2)}</span>
          {closed.length > 1 ? (
            <span className={`rk-pill ${change >= 0 ? '' : 'rk-pill--soft'}`}>{change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(2)} desde {first.period}</span>
          ) : null}
        </div>
        <LineChart points={points.map((p) => ({ label: p.period, value: p.average, current: p.inProgress }))} />
        <div className="rk-line__x">{points.map((p) => <span key={p.period} className={p.inProgress ? 'is-current' : ''}>{p.period}</span>)}</div>
      </section>
      <section className="rk-card rk-card--flush">
        <ul className="rk-hist">
          {[...points].reverse().map((p) => (
            <li key={p.period} className={p.inProgress ? 'is-current' : ''}>
              <span className="rk-hist__sem">{p.period}<small>{p.inProgress ? 'en curso' : p.credits ? `${p.credits} cr` : 'libreta'}</small></span>
              <span className="rk-hist__bar"><Bar value={p.average} color={p.inProgress ? 'var(--action)' : '#b8893a'} /></span>
              <span className="rk-num rk-hist__avg">{p.average.toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="rk-foot">Los semestres cerrados usan tu libreta oficial; el actual, tus notas parciales.</p>
    </>
  );
}

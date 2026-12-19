import { useEffect, useMemo, useState } from 'react';
import SearchBox from '../../ui/SearchBox';
import Icon from '../../ui/Icon';
import { areaPath } from '../../lib/icons';
import { hasStoredSession } from '../../data/webAuth';
import { Helmet } from 'react-helmet-async';
import { renderDocumentalPlan } from '../../lib/documentalCurriculum';
import { useServerRendered } from '../../lib/useServerRendered';
import {
  PLAY_STORE_URL,
  readEmbeddedMalla,
  type MallaCourseView,
  type MallaListView,
  type MallaPageData,
  type MallaPlanView,
} from '../../usecases/BuildCurriculumView';

/**
 * /malla/* — pinta la vista que construyó api/malla.ts (no consulta nada).
 * El marcado sigue al HTML del servidor clase por clase: lo que Google indexa
 * es lo mismo con o sin JavaScript. Los enlaces entre niveles son <a> porque
 * cada nivel lo renderiza la función.
 */
export default function MallaPage() {
  const { data, gaveUp } = useServerRendered<MallaPageData>(readEmbeddedMalla);

  if (!data) {
    return gaveUp ? (
      <article className="section-hero malla">
        <Helmet><meta name="robots" content="noindex, follow" /></Helmet>
        <div className="container">
          <h1 className="display malla__title">No pudimos cargar la malla</h1>
          <p className="malla__lead">Inténtalo de nuevo en unos minutos.</p>
        </div>
      </article>
    ) : null;
  }

  if (data.kind === 'document') {
    return <>
      <Helmet>
        <title>{data.head.title}</title><meta name="description" content={data.head.description} />
        <meta name="robots" content={data.head.robots} /><link rel="canonical" href={data.head.canonical} />
        <script type="application/ld+json">{JSON.stringify(data.jsonLd)}</script>
      </Helmet>
      <div dangerouslySetInnerHTML={{__html:renderDocumentalPlan(data.university,data.plan)}} />
    </>;
  }
  return (
    <article className="section-hero malla">
      <Helmet>
        <title>{data.head.title}</title>
        <meta name="description" content={data.head.description} />
        <meta name="robots" content={data.head.robots} />
        {data.kind !== 'not_found' && <link rel="canonical" href={data.head.canonical} />}
        {data.kind !== 'not_found' && (
          <script type="application/ld+json">{JSON.stringify(data.jsonLd)}</script>
        )}
      </Helmet>
      <div className="container">
        <nav className="crumbs" aria-label="Migas de pan">
          {data.breadcrumbs.map((c, i) => (
            <span key={c.path + i}>
              {i > 0 && <span aria-hidden="true">/</span>}
              {i === data.breadcrumbs.length - 1
                ? <span aria-current="page">{c.name}</span>
                : <a href={c.path}>{c.name}</a>}
            </span>
          ))}
        </nav>
        {data.kind === 'plan' && <PlanView v={data} />}
        {(data.kind === 'index' || data.kind === 'university') && <ListView v={data} />}
        {data.kind === 'not_found' && (
          <>
            <h1 className="display malla__title">Esta malla no está publicada</h1>
            <p className="malla__lead"><a href="/malla">Ver todas las mallas</a></p>
          </>
        )}
      </div>
    </article>
  );
}

function ListView({ v }: { v: MallaListView }) {
  return (
    <>
      <p className="kicker kicker--logo">
        {v.logo ? <img className="uni-logo uni-logo--m" src={v.logo} alt="" width={40} height={40} /> : null}
        Mallas curriculares
      </p>
      <h1 className="display malla__title">{v.heading}</h1>
      <p className="malla__lead">{v.intro}</p>
      <SearchBox variant="hero" />
      {v.groups.map((g) => (
        <section className="malla-list" key={g.title}>
          <h2>{g.title}</h2>
          <ul>
            {g.items.map((i) => (
              <li key={i.path}>
                <a className={`malla-list__item minimal-card${i.logo || i.icon ? ' malla-list__item--logo' : ''}`} href={i.path}>
                  {i.logo ? <img className="uni-logo uni-logo--l" src={i.logo} alt="" width={48} height={48} loading="lazy" /> : null}
                  {!i.logo && i.icon ? <span className={`area-ico area-ico--${i.icon}`}><Icon d={areaPath(i.icon)} size={22} /></span> : null}
                  <span className="malla-list__label">{i.label}</span>
                  <span className="kicker">{i.meta}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Progreso local: sin cuenta y sin PII. Clave por plan (los códigos solo
 *  significan algo dentro de un plan). */
function useApproved(key: string) {
  const [approved, setApproved] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(key);
      const arr: unknown = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(0, 500) : []);
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify([...approved])); } catch { /* sin storage: solo sesión */ }
  }, [key, approved]);
  const toggle = (code: string) => setApproved((prev) => {
    const next = new Set(prev);
    if (next.has(code)) next.delete(code); else next.add(code);
    return next;
  });
  return { approved, toggle, clear: () => setApproved(new Set()) };
}

/**
 * Récord real del estudiante para ESTE plan (fase 2, SPEC-0008). Solo se pide si
 * hay cuenta en este equipo, y solo se usa si el plan del servidor tiene
 * EXACTAMENTE los mismos cursos que la página (Derecho UNSA ≠ Derecho La Salle).
 */
type Record_ = { status: 'none' | 'loading' | 'other' | 'error' } | { status: 'mine'; approved: Record<string, number | null> };
function useMyRecord(pageCodes: string[]): Record_ {
  const [rec, setRec] = useState<Record_>(() => (hasStoredSession() ? { status: 'loading' } : { status: 'none' }));
  const key = pageCodes.join('|');
  useEffect(() => {
    if (!hasStoredSession()) return;
    let alive = true;
    import('../../data/webAuth')
      .then((m) => m.loadMyPlanProgress())
      .then((p) => {
        if (!alive) return;
        if (!p) return setRec({ status: 'none' });
        const mine = new Set(p.courseCodes);
        const page = key.split('|');
        const same = mine.size === page.length && page.every((c) => mine.has(c));
        setRec(same ? { status: 'mine', approved: p.approved } : { status: 'other' });
      })
      .catch(() => alive && setRec({ status: 'error' }));
    return () => { alive = false; };
  }, [key]);
  return rec;
}

function PlanView({ v }: { v: MallaPlanView }) {
  const [focus, setFocus] = useState<string | null>(null);
  const [target] = useState<string | null>(() => {
    try { return new URLSearchParams(window.location.search).get('curso'); } catch { return null; }
  });
  useEffect(() => {
    if (!target) return;
    const el = document.querySelector<HTMLElement>(`.malla-course[data-code="${CSS.escape(target)}"]`);
    if (!el) return;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
  }, [target]);
  const [showElectives, setShowElectives] = useState(true);
  const local = useApproved(`malla:${v.university.slug}/${v.program.slug}/${v.plan.year}`);
  const pageCodes = useMemo(() => v.terms.flatMap((t) => t.courses.map((c) => c.code)), [v.terms]);
  const record = useMyRecord(pageCodes);
  const fromRecord = record.status === 'mine';
  // Con récord, los aprobados vienen de la app y no se marcan a mano.
  const approved = useMemo(
    () => (record.status === 'mine' ? new Set(Object.keys(record.approved)) : local.approved),
    [record, local.approved],
  );
  const grades = record.status === 'mine' ? record.approved : {};
  const toggle = fromRecord ? () => {} : local.toggle;
  const clear = local.clear;

  const byCode = useMemo(() => {
    const m = new Map<string, MallaCourseView>();
    for (const t of v.terms) for (const c of t.courses) m.set(c.code, c);
    return m;
  }, [v.terms]);

  const focused = focus ? byCode.get(focus) : undefined;
  const reqSet = new Set(focused?.prereqs ?? []);
  const unlockSet = new Set(focused?.unlocks ?? []);

  const approvedCredits = [...approved].reduce((n, code) => {
    const c = byCode.get(code);
    return n + (c && !c.isElective ? c.credits ?? 0 : 0);
  }, 0);
  const pct = v.plan.requiredCredits ? Math.min(100, (approvedCredits / v.plan.requiredCredits) * 100) : 0;

  const stateOf = (c: MallaCourseView) => {
    if (approved.has(c.code)) return 'approved';
    if (c.prereqs.length && c.prereqs.every((r) => approved.has(r))) return 'available';
    if (!c.prereqs.length) return 'available';
    return 'locked';
  };

  return (
    <>
      <p className="kicker kicker--logo">
        {v.university.logo ? <img className="uni-logo uni-logo--s" src={v.university.logo} alt="" width={22} height={22} /> : null}
        {v.university.shortName}{v.program.faculty ? ` · ${v.program.faculty}` : ''} · Plan {v.plan.year}{v.plan.isCurrent ? ' vigente' : ''}
      </p>
      {/* `??`: el CDN puede servir HTML cacheado de antes de que existiera `heading`. */}
      <h1 className="display malla__title">{v.heading ?? `Malla curricular de ${v.program.name}`}</h1>
      <p className="malla__lead">
        Cursos por semestre, créditos y prerrequisitos del plan de estudios {v.plan.year} de {v.program.name} en la {v.university.name}.
      </p>

      {v.versions.length > 1 && (
        <nav className="malla-versions" aria-label="Versiones del plan">
          <span className="kicker">Planes</span>
          {v.versions.map((x) => (
            <a key={x.year} href={x.path} className={`chip chip--s${x.year === v.plan.year ? ' chip--active' : ''}`}>
              {x.year}{x.isCurrent ? ' · vigente' : ''}
            </a>
          ))}
        </nav>
      )}

      <dl className="malla-stats">
        {[
          [v.plan.requiredCredits, 'créditos obligatorios'],
          [v.stats.required, 'cursos obligatorios'],
          [v.stats.electives, 'electivas ofertadas'],
          [v.stats.prerequisites, 'prerrequisitos'],
        ].map(([n, l]) => (
          <div className="malla-stat" key={l}><dt>{l}</dt><dd className="display">{n}</dd></div>
        ))}
      </dl>

      <div className="malla-toolbar card card--glass">
        <div className="malla-progress">
          <span className="kicker">
            {fromRecord ? 'Tu avance real · según tu récord en la app' : 'Tu avance · se guarda en este equipo'}
          </span>
          <div className="malla-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100}
               aria-valuenow={Math.round(pct)} aria-label="Créditos obligatorios aprobados">
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="mono malla-progress__num">{approvedCredits} / {v.plan.requiredCredits} cr.</span>
        </div>
        <div className="malla-toolbar__actions">
          <button type="button" className="chip chip--s" aria-pressed={showElectives}
                  onClick={() => setShowElectives((s) => !s)}>Electivas</button>
          {!fromRecord && approved.size > 0 && <button type="button" className="chip chip--s" onClick={clear}>Reiniciar</button>}
        </div>
      </div>
      <p className="malla-hint">
        {fromRecord
          ? 'Toca un curso para ver qué necesita y qué desbloquea. Tus cursos aprobados se actualizan solos desde la app.'
          : 'Toca un curso para ver qué necesita y qué desbloquea. Marca ✓ los que ya aprobaste.'}
        {record.status === 'none' ? <> <a href={`/ingresar?next=${encodeURIComponent(v.currentPath)}`}>Entra con tu cuenta</a> para ver tu avance real.</> : null}
      </p>

      <div className={`malla-grid${focus ? ' malla-grid--focus' : ''}`}>
        {v.terms.map((t) => (
          <section className="malla-term" key={t.key} aria-labelledby={`t-${t.key}`}>
            <header className="malla-term__head">
              <h2 id={`t-${t.key}`}>{t.label}</h2>
              <p className="kicker">{t.sublabel} · {t.credits} cr.</p>
            </header>
            <ul className="malla-term__list">
              {t.courses.filter((c) => showElectives || !c.isElective).map((c) => {
                const rel = focus === c.code ? 'self' : reqSet.has(c.code) ? 'req' : unlockSet.has(c.code) ? 'unlock' : '';
                return (
                  <li key={c.code} data-code={c.code} data-rel={rel || undefined} data-state={stateOf(c)}
                      data-target={target === c.code ? 'true' : undefined}
                      className={`malla-course${c.isElective ? ' malla-course--elective' : ''}`}
                      tabIndex={0}
                      onMouseEnter={() => setFocus(c.code)} onMouseLeave={() => setFocus(null)}
                      onFocus={() => setFocus(c.code)} onBlur={() => setFocus(null)}>
                    <span className="malla-course__code mono">{c.code}</span>
                    <button type="button" className="malla-course__check" aria-pressed={approved.has(c.code)} disabled={fromRecord}
                            aria-label={`${approved.has(c.code) ? 'Desmarcar' : 'Marcar'} ${c.name} como aprobado`}
                            onClick={() => toggle(c.code)}>✓</button>
                    <h3 className="malla-course__name">{c.name}</h3>
                    <p className="malla-course__meta">
                      {c.credits != null ? `${c.credits} créditos` : ''}{c.isElective ? ' · electiva' : ''}{c.hours ? ` · ${c.hours}` : ''}
                      {grades[c.code] != null ? <strong className="malla-course__grade"> · nota {grades[c.code]}</strong> : null}
                    </p>
                    {c.prereqs.length > 0 && (
                      <p className="malla-course__req">
                        Requiere: {c.prereqs.map((r, i) => (
                          <span key={r}>{i > 0 && ', '}<span className="mono">{r}</span></span>
                        ))}
                      </p>
                    )}
                    {c.requiredCreditsPrereq ? <p className="malla-course__req">Requiere {c.requiredCreditsPrereq} créditos aprobados</p> : null}
                    {c.libraryPath && <a className="malla-course__lib" href={c.libraryPath}>{c.materialCount} materiales</a>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {v.image && (
        <figure className="malla-figure">
          <a href={v.image.path}>
            <img src={v.image.path} alt={v.image.alt} width={v.image.width} height={v.image.height}
                 loading="lazy" decoding="async" />
          </a>
          <figcaption>
            La malla de {v.program.name} en una sola imagen, con los cursos obligatorios de cada semestre.{' '}
            <a href={v.image.path}>Abrir la imagen en tamaño completo</a>
          </figcaption>
        </figure>
      )}

      <section className="malla-faq">
        <h2>Preguntas frecuentes</h2>
        {v.faq.map((f) => (
          <details key={f.q}><summary><h3>{f.q}</h3></summary><p>{f.a}</p></details>
        ))}
      </section>

      {v.related.length > 0 && (
        <section className="malla-related">
          <h2>Otras carreras de la {v.university.shortName}</h2>
          <ul>
            {v.related.map((r) => <li key={r.path}><a className="chip" href={r.path}>{r.label}</a></li>)}
          </ul>
        </section>
      )}

      <p className="malla-source">
        Fuente: <a href={v.plan.sourceUrl} rel="nofollow noopener">plan de estudios oficial</a>.{' '}
        UniCali es un proyecto independiente y no está afiliado a la {v.university.shortName}.
      </p>
      <p>
        {v.libraryPath && <><a href={v.libraryPath}>Exámenes y apuntes de {v.program.name}</a> ·{' '}</>}
        {v.calculatorPath && <><a href={v.calculatorPath}>Promedio ponderado de {v.program.name}</a> ·{' '}</>}
        <a href={PLAY_STORE_URL} rel="noopener">Lleva tu avance en la app UniCali</a>
      </p>
    </>
  );
}

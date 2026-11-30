import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { hasStoredSession } from '../../data/webAuth';
import {
  cohortLabel, inviteIsForOthers, missingText, titleCaseEs, toInviteCode,
  type RankingBase, type RankingScope, type RankingTask, type RankingView,
} from '../../domain/Ranking';
import type { InviteSummary, RankingLoad } from '../../data/memberRanking';
import { AliasAvatar, Delta, Meter, Podium, RankRow, Skeleton } from './parts';
import { fmt } from './format';
import { CourseDetailView, CoursesView, HistoryView, LevelsView } from './views';
import './ranking.css';

/**
 * /ranking — módulo Ranking de la web app (SPEC-0009). Diseño «STATICS» de
 * Claude Design adaptado a lo que el servidor permite mostrar.
 *
 * SOLO LECTURA. Elegir el alias, actualizar notas y sincronizar la libreta se
 * hacen en la app (el portal y App Check viven allí; un único escritor). Si
 * falta algo, el módulo lo dice y no lo imita.
 *
 * `?invite=<código>` conserva el contexto de una invitación: se mide su llegada
 * y, si era de otra cohorte, se avisa. Una invitación nunca abre otra cohorte.
 */
const APP_URL = 'https://play.google.com/store/apps/details?id=com.mantra.unsap';

type Tab = 'posiciones' | 'cursos' | 'niveles' | 'historico';
const TABS: { id: Tab; label: string }[] = [
  { id: 'posiciones', label: 'Posiciones' },
  { id: 'cursos', label: 'Mis cursos' },
  { id: 'niveles', label: 'Niveles' },
  { id: 'historico', label: 'Histórico' },
];

const STEP: Record<RankingTask, string> = {
  alias: 'Elige tu alias',
  grades: 'Actualiza tus notas',
  transcript: 'Sincroniza tu libreta',
  year: 'Confirma tu año de ingreso',
};

export default function RankingPage() {
  const [params, setParams] = useSearchParams();
  const invite = toInviteCode(params.get('invite'));
  const tab = (TABS.find((t) => t.id === params.get('vista'))?.id ?? 'posiciones') as Tab;
  const courseIdx = /^\d{1,2}$/.test(params.get('curso') ?? '') ? Number(params.get('curso')) : null;

  const [load, setLoad] = useState<RankingLoad | null>(null);
  const [alt, setAlt] = useState<{ scope: RankingScope; load: RankingLoad | null } | null>(null);
  const [inviteInfo, setInviteInfo] = useState<InviteSummary | null>(null);
  const [moduleOff, setModuleOff] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const next = `/ranking${invite ? `?invite=${invite}` : ''}`;

  useEffect(() => {
    if (!hasStoredSession()) {
      window.location.replace(`/ingresar?next=${encodeURIComponent(next)}`);
      return;
    }
    let alive = true;
    (async () => {
      const mods = await import('../../data/universityModules');
      const modules = await mods.refreshModules().catch(() => null);
      if (modules && modules[mods.RANKING_MODULE] === false) { if (alive) setModuleOff(true); return; }
      const m = await import('../../data/memberRanking');
      const res = await m.loadRanking('unlock').catch((): RankingLoad => ({ kind: 'error' }));
      if (!alive) return;
      if (res.kind === 'signed_out') { window.location.replace(`/ingresar?next=${encodeURIComponent(next)}`); return; }
      setLoad(res);
      if (invite) {
        m.reportInviteLanded(invite).catch(() => {});
        const info = await m.getInviteSummary(invite).catch(() => null);
        if (alive) setInviteInfo(info);
      }
    })();
    return () => { alive = false; };
  }, [invite, next]);

  const view: RankingView | null = load?.kind === 'view' ? load.view : null;
  const base: RankingBase | null = view && 'base' in view ? view.base : null;
  const shown = alt ? (alt.load?.kind === 'view' ? alt.load.view : null) : view;
  const myAverage = view?.kind === 'open' ? view.me?.average ?? null : null;

  const go = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v == null) p.delete(k);
      else p.set(k, v);
    }
    setParams(p, { replace: false });
    window.scrollTo({ top: 0 });
  };

  async function toggle(scope: RankingScope) {
    if (!base || scope === base.scope) { setAlt(null); return; }
    setAlt({ scope, load: null });
    const m = await import('../../data/memberRanking');
    setAlt({ scope, load: await m.loadRanking(scope).catch((): RankingLoad => ({ kind: 'error' })) });
  }

  async function share() {
    const m = await import('../../data/memberRanking');
    const url = await m.getMyInviteUrl();
    if (!url) { setNote('No pudimos crear tu enlace. Inténtalo en unos minutos.'); return; }
    const text = '¿Qué puesto ocupas en tu promoción? Únete al ranking con un alias';
    try {
      if (navigator.share) { await navigator.share({ title: 'Ranking · UniCali', text, url }); return; }
      await navigator.clipboard.writeText(`${text} 👇\n${url}`);
      setNote('Enlace copiado. Pégalo en el grupo de tu salón.');
    } catch { /* cerró la hoja de compartir */ }
  }

  const head = (
    <Helmet>
      <title>Ranking | UniCali</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );

  if (moduleOff) {
    return (
      <article className="rk">{head}
        <section className="rk-card rk-empty rk-wrap">
          <h1 className="rk-h1">Ranking</h1>
          <p>El ranking aún no está disponible en tu universidad: necesita las notas del portal.</p>
          <a className="btn btn--ghost" href="/inicio">Volver al inicio</a>
        </section>
      </article>
    );
  }

  const isOpen = shown?.kind === 'open';
  // Dentro (aunque la cohorte aún no se active): lo propio —cursos, histórico— ya sirve.
  const inside = view?.kind === 'open' || view?.kind === 'forming' || view?.kind === 'paused';
  const period = base?.period ?? null;

  return (
    <article className="rk">
      {head}
      {/* Banda guinda: título, cohorte, perspectiva e invitar. */}
      <header className={`rk-band${isOpen && tab === 'posiciones' && courseIdx == null ? ' rk-band--podium' : ''}`}>
        <div className="rk-wrap">
          <div className="rk-band__top">
            <div>
              <p className="rk-kicker rk-kicker--light">{period ? `Semestre ${period}` : 'Ranking académico'}</p>
              <h1 className="rk-band__h1">Ranking</h1>
              {base ? <p className="rk-band__sub">{cohortLabel(alt && shown && 'base' in shown ? shown.base : base, titleCaseEs)}</p> : null}
            </div>
            {base?.inviteEnabled ? (
              <button type="button" className="rk-icon-btn" onClick={share} aria-label="Invitar a tus compañeros">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
              </button>
            ) : null}
          </div>
          {inside ? (
            <nav className="rk-tabs" aria-label="Secciones del ranking">
              {TABS.map((t) => (
                <button key={t.id} type="button" className={`rk-tab${tab === t.id && courseIdx == null ? ' is-active' : ''}`}
                  aria-current={tab === t.id ? 'page' : undefined} onClick={() => go({ vista: t.id === 'posiciones' ? null : t.id, curso: null })}>
                  {t.label}
                </button>
              ))}
            </nav>
          ) : null}
          {view?.kind === 'open' && tab === 'posiciones' && base?.promotionAvailable ? (
            <div className="rk-chips" role="tablist" aria-label="Comparar con">
              {(['promotion', 'career'] as const).map((s) => {
                const active = (alt?.scope ?? base.scope) === s;
                return (
                  <button key={s} type="button" role="tab" aria-selected={active} className={`rk-chip${active ? ' is-active' : ''}`} onClick={() => toggle(s)}>
                    {s === 'promotion' ? `Mi promoción${base.admissionYear ? ` · ${base.admissionYear}` : ''}` : 'Toda la carrera'}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </header>

      <div className="rk-wrap rk-body">
        {note ? <p className="rk-note" role="status">{note}</p> : null}
        {inviteInfo && base && inviteIsForOthers(inviteInfo, base) ? (
          <p className="rk-note">
            Esta invitación era para {inviteInfo.career ? titleCaseEs(inviteInfo.career) : 'otra carrera'}
            {inviteInfo.admissionYear ? ` · Ingreso ${inviteInfo.admissionYear}` : ''}. Aquí ves el ranking de los tuyos.
          </p>
        ) : null}

        {!load || (alt && !alt.load) ? <Skeleton /> : null}
        {load?.kind === 'error' || alt?.load?.kind === 'error' ? (
          <section className="rk-card rk-empty"><p>No pudimos cargar el ranking. Inténtalo de nuevo en unos minutos.</p></section>
        ) : null}

        {view && !inside ? <Locked view={view} onShare={share} /> : null}

        {inside && courseIdx != null ? (
          <CourseDetailView period={period} index={courseIdx} onBack={() => go({ curso: null, vista: 'cursos' })} />
        ) : inside && tab === 'cursos' ? (
          <CoursesView period={period} onOpen={(i) => go({ curso: String(i), vista: 'cursos' })} />
        ) : inside && tab === 'niveles' ? (
          <LevelsView period={period} myAverage={myAverage} />
        ) : inside && tab === 'historico' ? (
          <HistoryView />
        ) : shown?.kind === 'open' ? (
          <Positions view={shown} />
        ) : shown && inside ? <Locked view={shown} onShare={share} compact={Boolean(alt)} /> : null}
      </div>
    </article>
  );
}

function Positions({ view }: { view: Extract<RankingView, { kind: 'open' }> }) {
  const podium = view.rows.slice(0, 3);
  const rest = view.rows.slice(3);
  const meInList = view.rows.some((r) => r.isMe);
  const where = view.base.scope === 'promotion' ? 'en tu promoción' : 'en tu carrera';
  return (
    <>
      <div className="rk-podium-wrap"><Podium rows={podium} /></div>
      {rest.length ? (
        <>
          <p className="rk-section-head"><span>Posiciones 4 – {view.total}</span><span>promedio</span></p>
          <ol className="rk-card rk-card--flush rk-list">{rest.map((r, i) => <RankRow key={`${r.rank}-${i}`} r={r} />)}</ol>
        </>
      ) : null}
      {view.me ? (
        <div className={`rk-mebar${meInList ? '' : ' is-pinned'}`}>
          <span className="rk-mebar__pos">{view.me.rank ?? '—'}</span>
          <AliasAvatar alias={view.me.alias} size={34} />
          <span className="rk-mebar__who">
            <small>Tu posición {where}</small>
            <span>{view.me.alias === 'Anónimo' ? 'Tú' : view.me.alias} · de {view.total}</span>
          </span>
          <Delta value={view.me.delta} />
          <span className="rk-mebar__avg"><span className="rk-num rk-num--m">{fmt(view.me.average)}</span><small>promedio</small></span>
        </div>
      ) : null}
      {view.prevRank && view.prevPeriod ? (
        <p className="rk-foot">En {view.prevPeriod} quedaste #{view.prevRank} con tu libreta oficial.</p>
      ) : null}
      <p className="rk-foot">Solo cuentan quienes tienen sus notas al día. Nadie ve tu nombre ni tus notas: solo tu alias.</p>
    </>
  );
}

function Locked({ view, onShare, compact = false }: { view: RankingView; onShare: () => void; compact?: boolean }) {
  switch (view.kind) {
    case 'needs_account':
      return (
        <section className="rk-card rk-gate">
          <h2 className="rk-h2">Completa tu cuenta</h2>
          <p className="rk-muted">El ranking es para estudiantes con cuenta de UniCali.</p>
          <a className="btn btn--primary" href="/registro?next=/ranking">Completar registro</a>
        </section>
      );
    case 'needs_app': {
      const steps: RankingTask[] = ['alias', 'grades', 'transcript', ...(view.pending.includes('year') ? ['year' as const] : [])];
      return (
        <section className="rk-card rk-gate">
          <h2 className="rk-h2">Termina de entrar desde la app</h2>
          <p className="rk-muted">Tus notas y tu libreta se leen del portal, y eso solo lo hace la app. Cuando acabes, tu puesto aparece también aquí.</p>
          <ol className="rk-steps">
            {steps.map((s, i) => {
              const done = view.done.includes(s) && !view.pending.includes(s);
              return (
                <li key={s} className={done ? 'is-done' : ''}>
                  <span className="rk-steps__n" aria-hidden="true">{done ? '✓' : i + 1}</span>
                  <span>{STEP[s]}</span>
                  {done ? <small>Listo</small> : null}
                </li>
              );
            })}
          </ol>
          <a className="btn btn--primary" href={APP_URL} rel="noopener">Abrir UniCali</a>
        </section>
      );
    }
    case 'forming':
      return (
        <section className="rk-card rk-gate">
          <Meter filled={view.filled} slots={view.slots} />
          <h2 className="rk-h2">{missingText(view.missing)}</h2>
          <p className="rk-muted">{compact ? 'Esta perspectiva se activa cuando entren más compañeros.' : 'Invita a tu salón: cada quien entra con su alias y nadie ve nombres ni notas.'}</p>
          <button type="button" className="btn btn--primary" onClick={onShare}>Invitar a mi salón</button>
        </section>
      );
    case 'paused':
      return (
        <section className="rk-card rk-gate">
          <h2 className="rk-h2">Ranking en pausa</h2>
          <p className="rk-muted">
            Salió una evaluación nueva. Se reactiva en cuanto {view.staleCount === 1 ? '1 compañero actualice' : `${view.staleCount} compañeros actualicen`} sus notas.
          </p>
        </section>
      );
    default:
      return null;
  }
}

import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { hasStoredSession } from '../../data/webAuth';
import {
  cohortLabel,
  inviteIsForOthers,
  missingText,
  titleCaseEs,
  toInviteCode,
  type RankingBase,
  type RankingRow,
  type RankingScope,
  type RankingTask,
  type RankingView,
} from '../../domain/Ranking';
import type { InviteSummary, RankingLoad } from '../../data/memberRanking';
import './ranking.css';

/**
 * /ranking — el Ranking académico de MI cohorte, en la web (SPEC-0009).
 *
 * Solo lectura. Lo que exige el portal (actualizar notas, sincronizar la libreta)
 * y elegir el alias viven en la app: la web lo dice con claridad y no lo imita.
 * `?invite=<código>` conserva el contexto de una invitación: se mide su llegada y,
 * si era de otra cohorte, se dice que se muestra la propia. Nunca da acceso a otra.
 */
const APP_URL = 'https://play.google.com/store/apps/details?id=com.mantra.unsap';

const TASK_TEXT: Record<RankingTask, string> = {
  alias: 'Elige tu alias de ranking',
  grades: 'Actualiza tus notas del semestre',
  transcript: 'Sincroniza tu libreta',
  year: 'Confirma tu año de ingreso actualizando tus notas',
};

const ago = (n: number) => (n > 0 ? `▲${n}` : n < 0 ? `▼${-n}` : '');

export default function RankingPage() {
  const [params] = useSearchParams();
  const invite = toInviteCode(params.get('invite'));
  const [load, setLoad] = useState<RankingLoad | null>(null);
  const [alt, setAlt] = useState<{ scope: RankingScope; load: RankingLoad | null } | null>(null);
  const [inviteInfo, setInviteInfo] = useState<InviteSummary | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const next = `/ranking${invite ? `?invite=${invite}` : ''}`;

  useEffect(() => {
    if (!hasStoredSession()) {
      window.location.replace(`/ingresar?next=${encodeURIComponent(next)}`);
      return;
    }
    let alive = true;
    import('../../data/memberRanking').then(async (m) => {
      const res = await m.loadRanking('unlock').catch((): RankingLoad => ({ kind: 'error' }));
      if (!alive) return;
      if (res.kind === 'signed_out') {
        window.location.replace(`/ingresar?next=${encodeURIComponent(next)}`);
        return;
      }
      setLoad(res);
      if (invite) {
        m.reportInviteLanded(invite).catch(() => {});
        const info = await m.getInviteSummary(invite).catch(() => null);
        if (alive) setInviteInfo(info);
      }
    });
    return () => { alive = false; };
  }, [invite, next]);

  const view: RankingView | null = load?.kind === 'view' ? load.view : null;
  const primaryScope: RankingScope | null = view && 'base' in view ? view.base.scope : null;
  const showingAlt = alt?.load?.kind === 'view' ? alt.load.view : null;
  const shown = alt ? showingAlt : view;

  async function toggle(scope: RankingScope) {
    if (scope === primaryScope) { setAlt(null); return; }
    setAlt({ scope, load: null });
    const m = await import('../../data/memberRanking');
    const res = await m.loadRanking(scope).catch((): RankingLoad => ({ kind: 'error' }));
    setAlt({ scope, load: res });
  }

  async function share() {
    const m = await import('../../data/memberRanking');
    const url = await m.getMyInviteUrl();
    if (!url) { setShareNote('No pudimos crear tu enlace. Inténtalo en unos minutos.'); return; }
    const text = '¿Qué puesto ocupas en tu promoción? Únete al ranking con un alias';
    try {
      if (navigator.share) { await navigator.share({ title: 'Ranking UniCali', text, url }); return; }
      await navigator.clipboard.writeText(`${text} 👇\n\n${url}`);
      setShareNote('Enlace copiado. Pégalo en el grupo de tu salón.');
    } catch {
      /* el usuario cerró la hoja de compartir */
    }
  }

  return (
    <article className="ranking">
      <Helmet>
        <title>Ranking | UniCali</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container ranking__inner">
        <header className="ranking__head">
          <div>
            <p className="kicker">Ranking académico</p>
            <h1 className="display ranking__title">
              {view && 'base' in view ? cohortLabel(view.base, titleCaseEs) : 'Tu ranking'}
            </h1>
            {view && 'base' in view && view.base.period ? (
              <p className="ranking__meta">Semestre {view.base.period} · con alias, sin nombres ni notas de nadie</p>
            ) : null}
          </div>
          {view && 'base' in view && view.base.inviteEnabled ? (
            <button type="button" className="btn btn--ghost ranking__share" onClick={share} aria-label="Invitar a tus compañeros">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              Invitar
            </button>
          ) : null}
        </header>
        {shareNote ? <p className="ranking__note" role="status">{shareNote}</p> : null}

        {inviteInfo && view && 'base' in view && inviteIsForOthers(inviteInfo, view.base) ? (
          <p className="ranking__note">
            Te invitaron al ranking de {inviteInfo.career ? titleCaseEs(inviteInfo.career) : 'otra carrera'}
            {inviteInfo.admissionYear ? ` (ingreso ${inviteInfo.admissionYear})` : ''}. Cada quien ve el de los suyos: este es el tuyo.
          </p>
        ) : null}

        {view && 'base' in view && view.base.promotionAvailable && view.kind === 'open' ? (
          <div className="ranking__tabs" role="tablist" aria-label="Comparar con">
            {(['promotion', 'career'] as const).map((s) => {
              const active = (alt?.scope ?? primaryScope) === s;
              return (
                <button key={s} type="button" role="tab" aria-selected={active}
                  className={`ranking__tab${active ? ' is-active' : ''}`} onClick={() => toggle(s)}>
                  {s === 'promotion' ? `Mi promoción${view.base.admissionYear ? ` · ${view.base.admissionYear}` : ''}` : 'Toda la carrera'}
                </button>
              );
            })}
          </div>
        ) : null}

        {!load || (alt && !alt.load) ? <RankingSkeleton /> : null}
        {load?.kind === 'error' || alt?.load?.kind === 'error' ? (
          <section className="card ranking__card"><p>No pudimos cargar el ranking. Inténtalo de nuevo en unos minutos.</p></section>
        ) : null}
        {shown ? <ViewBody view={shown} onShare={share} /> : null}
      </div>
    </article>
  );
}

function ViewBody({ view, onShare }: { view: RankingView; onShare: () => void }) {
  switch (view.kind) {
    case 'needs_account':
      return (
        <section className="card ranking__card">
          <h2 className="ranking__h2">Completa tu cuenta</h2>
          <p className="page-lead">El ranking es para estudiantes con cuenta de UniCali.</p>
          <a className="btn btn--primary" href="/registro?next=/ranking">Completar registro</a>
        </section>
      );
    case 'needs_app':
      return <NeedsApp pending={view.pending} />;
    case 'forming':
      return (
        <section className="card ranking__card">
          <Meter filled={view.filled} slots={view.slots} />
          <h2 className="ranking__h2">{missingText(view.missing)}</h2>
          <p className="page-lead">Invita a tu salón. Nadie ve tu nombre ni tus notas: solo tu alias.</p>
          <button type="button" className="btn btn--primary" onClick={onShare}>Invitar a mis compañeros</button>
        </section>
      );
    case 'paused':
      return (
        <section className="card ranking__card">
          <h2 className="ranking__h2">El ranking está en pausa</h2>
          <p className="page-lead">
            Salió una evaluación nueva. Vuelve en cuanto {view.staleCount === 1 ? '1 compañero actualice' : `${view.staleCount} compañeros actualicen`} sus notas.
          </p>
        </section>
      );
    case 'open':
      return <OpenRanking rows={view.rows} me={view.me} total={view.total} base={view.base} />;
  }
}

function NeedsApp({ pending }: { pending: RankingTask[] }) {
  return (
    <section className="card ranking__card">
      <h2 className="ranking__h2">Termina de entrar desde la app</h2>
      <p className="page-lead">
        Tus notas y tu libreta se leen del portal de tu universidad, y eso solo lo hace la app. Cuando lo
        tengas, vuelve aquí: verás tu puesto también en la web.
      </p>
      <ul className="ranking__tasks">
        {pending.map((t) => <li key={t}>{TASK_TEXT[t]}</li>)}
      </ul>
      <a className="btn btn--primary" href={APP_URL} rel="noopener">Abrir UniCali</a>
    </section>
  );
}

function OpenRanking({ rows, me, total, base }: { rows: RankingRow[]; me: RankingRow | null; total: number; base: RankingBase }) {
  const meVisible = rows.some((r) => r.isMe);
  return (
    <>
      {me ? (
        <section className="card card--wine ranking__me">
          <span className="kicker">Tu puesto</span>
          <span className="display ranking__me-rank">#{me.rank ?? '—'}</span>
          <span>
            de {total} {base.scope === 'promotion' ? 'en tu promoción' : 'en tu carrera'} · promedio {me.average.toFixed(2)}
            {me.delta ? ` · ${ago(me.delta)}` : ''}
          </span>
        </section>
      ) : null}
      <ol className="ranking__list">
        {rows.map((r, i) => (
          <li key={`${r.rank ?? 'x'}-${i}`} className={`ranking__row${r.isMe ? ' is-me' : ''}${r.rank != null && r.rank <= 3 ? ' is-podium' : ''}`}>
            <span className="ranking__pos">{r.rank ?? '—'}</span>
            <span className="ranking__alias">{r.isMe ? `${r.alias} (tú)` : r.alias}</span>
            {r.delta ? <span className={`ranking__delta${r.delta > 0 ? ' up' : ' down'}`}>{ago(r.delta)}</span> : <span />}
            <span className="ranking__avg">{r.average.toFixed(2)}</span>
          </li>
        ))}
        {me && !meVisible ? (
          <li className="ranking__row is-me is-pinned">
            <span className="ranking__pos">{me.rank ?? '—'}</span>
            <span className="ranking__alias">Tú</span>
            <span />
            <span className="ranking__avg">{me.average.toFixed(2)}</span>
          </li>
        ) : null}
      </ol>
    </>
  );
}

function Meter({ filled, slots }: { filled: number; slots: number }) {
  return (
    <div className="ranking__meter" aria-hidden="true">
      {Array.from({ length: slots }, (_, i) => <span key={i} className={i < filled ? 'on' : ''} />)}
    </div>
  );
}

function RankingSkeleton() {
  return (
    <div className="ranking__skeleton" aria-busy="true" aria-label="Cargando ranking">
      {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
    </div>
  );
}

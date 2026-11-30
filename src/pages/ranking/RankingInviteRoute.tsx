import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useParams } from 'react-router-dom';
import { hasStoredSession } from '../../data/webAuth';
import { toInviteCode } from '../../domain/Ranking';

/**
 * /r/<código> cuando lo pinta el SPA y no la función api/ranking-invite.
 *
 * Normalmente nunca se monta: la ruta está en la lista de exclusión del service
 * worker y la sirve la función (vista previa, OG). Existe para que, si el SPA la
 * pinta igual (un service worker antiguo antes de actualizarse, una navegación
 * interna), nunca salga el 404 — el bug del 2026-11-29:
 *   · con sesión → el ranking en la web, con el contexto de la invitación;
 *   · sin sesión → se recarga UNA vez para que la sirva la función; si el SPA
 *     vuelve a pintarla, una invitación mínima con las dos salidas.
 */
export default function RankingInviteRoute() {
  const code = toInviteCode(useParams().code);
  const signedIn = hasStoredSession() !== null;
  const key = `ssr-reload:/r/${code ?? ''}`;
  const [gaveUp] = useState(() => {
    try { return sessionStorage.getItem(key) === '1'; } catch { return true; }
  });

  useEffect(() => {
    if (signedIn) {
      window.location.replace(code ? `/ranking?invite=${code}` : '/ranking');
      return;
    }
    if (gaveUp || !code) return;
    try { sessionStorage.setItem(key, '1'); } catch { return; }
    window.location.replace(`/r/${code}`);
  }, [signedIn, gaveUp, code, key]);

  if (signedIn || (!gaveUp && code)) return null;
  const next = encodeURIComponent(code ? `/ranking?invite=${code}` : '/ranking');
  return (
    <article className="section-hero">
      <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>
      <div className="container" style={{ maxWidth: '560px' }}>
        <p className="kicker">Ranking académico</p>
        <h1>Te invitaron al ranking de tu promoción</h1>
        <p className="page-lead">Compara tu promedio de forma anónima, con un alias.</p>
        <p style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
          <a className="btn btn--primary" href={`/ingresar?next=${next}`}>Ver en la web</a>
          <a className="btn btn--ghost" href="/descargar">Descargar la app</a>
        </p>
      </div>
    </article>
  );
}

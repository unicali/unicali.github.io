import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { completeSignIn } from '../../data/webAuth';
import type { SignInOutcome } from '../../domain/Session';
import { outcomeMessage } from './accountCopy';

/**
 * /auth/callback — vuelta de Google. Intercambia el code (PKCE), pide el veredicto
 * al servidor y decide. El code es de un solo uso: la ref evita el doble intercambio
 * del modo estricto de React (el segundo fallaría y mostraría un error falso).
 */
export default function AuthCallback() {
  const navigate = useNavigate();
  const ran = useRef(false);
  const [outcome, setOutcome] = useState<SignInOutcome | null>(null);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const search = window.location.search;
    // Quitar el code de la URL y del historial cuanto antes (no debe quedar en Referer ni en el historial).
    window.history.replaceState(null, '', '/auth/callback');
    completeSignIn(search).then((o) => {
      if (o.kind === 'signed_in') navigate(o.next, { replace: true });
      else setOutcome(o);
    });
  }, [navigate]);

  const msg = outcome && outcome.kind !== 'signed_in' ? outcomeMessage(outcome) : null;

  return (
    <article className="section-hero account">
      <Helmet>
        <title>Ingresando… | UniCali</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container account__narrow">
        {!msg ? (
          <div className="account__card card card--glass" aria-live="polite">
            <span className="search__spinner account__spinner" aria-hidden="true" />
            <p className="kicker">Verificando tu cuenta</p>
          </div>
        ) : (
          <div className="account__card card card--glass" role="alert">
            <p className="kicker">No se completó el ingreso</p>
            <h1 className="account__card-title">{msg.title}</h1>
            <p className="page-lead">{msg.body}</p>
            <div className="cta-row">
              <a className="btn btn--primary" href="/ingresar">Intentar de nuevo</a>
              {outcome?.kind === 'needs_app_registration' ? (
                <a className="btn btn--ghost" href="/descargar">Descargar la app</a>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

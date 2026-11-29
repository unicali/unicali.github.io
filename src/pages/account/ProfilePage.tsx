import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { hasStoredSession, loadMyPlanProgress, loadMyProfile, signOut } from '../../data/webAuth';
import type { MyProfile } from '../../domain/Session';

/** /perfil — perfil propio en SOLO lectura (SPEC-0008 fase 1). Editar sigue en la app. */
export default function ProfilePage() {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [mallaPath, setMallaPath] = useState<string | null>(null);
  useEffect(() => {
    loadMyPlanProgress().then((p) => setMallaPath(p?.mallaPath ?? null)).catch(() => {});
  }, []);
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'out' } | { kind: 'error' } | { kind: 'ok'; p: MyProfile }>({ kind: 'loading' });

  useEffect(() => {
    let alive = true;
    loadMyProfile()
      .then((p) => alive && setState(p ? { kind: 'ok', p } : { kind: 'out' }))
      .catch(() => alive && setState({ kind: 'error' }));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    // Con sesión pero sin perfil (registro a medias) → terminar el registro; sin sesión → entrar.
    if (state.kind === 'out') window.location.replace(hasStoredSession() ? '/registro?next=/perfil' : '/ingresar?next=/perfil');
  }, [state.kind]);

  const leave = async () => {
    await signOut();
    window.location.assign('/');
  };

  return (
    <article className="section-hero account">
      <Helmet>
        <title>Mi perfil | UniCali</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container account__narrow">
        {state.kind === 'loading' || state.kind === 'out' ? (
          <div className="account__card card card--glass"><span className="search__spinner account__spinner" aria-hidden="true" /></div>
        ) : state.kind === 'error' ? (
          <div className="account__card card card--glass" role="alert">
            <h1 className="account__card-title">No pudimos cargar tu perfil</h1>
            <p className="page-lead">Inténtalo de nuevo en unos minutos.</p>
          </div>
        ) : (
          <>
            <section className="profile card card--glass">
              <div className="profile__head">
                {state.p.avatarUrl && !avatarFailed ? (
                  <img className="profile__avatar" src={state.p.avatarUrl} alt="" width={72} height={72}
                       referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
                ) : (
                  <span className="profile__avatar profile__avatar--initial" aria-hidden="true">
                    {(state.p.nickname || '·').charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <p className="kicker">{state.p.university ?? 'UniCali'}{state.p.verificationLevel > 0 ? ' · verificado' : ''}</p>
                  <h1 className="display profile__name">{state.p.nickname}</h1>
                  {state.p.realName ? <p className="profile__real">{state.p.realName}</p> : null}
                </div>
              </div>
              {state.p.isBanned ? <p className="account__error" role="alert">Tu cuenta tiene una restricción activa.</p> : null}
              <dl className="stat-grid">
                <div className="stat"><dt>Carrera</dt><dd className="profile__dd">{state.p.career ?? '—'}</dd></div>
                <div className="stat"><dt>Universidad</dt><dd className="profile__dd">{state.p.university ?? '—'}</dd></div>
                <div className="stat"><dt>Correo</dt><dd className="profile__dd">{state.p.email ?? '—'}</dd></div>
              </dl>
              {state.p.bio ? <p className="page-lead profile__bio">{state.p.bio}</p> : null}
              <div className="cta-row">
                <a className="btn btn--primary" href={mallaPath ?? '/malla'}>{mallaPath ? 'Mi malla' : 'Ver mallas'}</a>
                <button type="button" className="btn btn--ghost" onClick={leave}>Cerrar sesión</button>
              </div>
            </section>
            <nav className="sidebar__legal profile__legal" aria-label="Información">
              <a href="/">Acerca de UniCali</a><a href="/privacidad">Privacidad</a><a href="/terminos">Términos</a>
              <a href="/eliminar-cuenta">Eliminar cuenta</a><a href="/status">Estado</a>
            </nav>
            <p className="account__legal">Para cambiar tu perfil usa la app. En «Mi malla» ves tus cursos aprobados con tu nota. Muy pronto, también tu biblioteca.</p>
          </>
        )}
      </div>
    </article>
  );
}

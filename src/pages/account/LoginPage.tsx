import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { signInWithGoogle } from '../../data/webAuth';
import { HOME_UNIVERSITIES, universityLogoPath } from '../../data/universityLogos';
import EmailAccess from './EmailAccess';

/** /ingresar — entrar o crear la cuenta: Google o correo de la universidad (como la app). */
export default function LoginPage() {
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle(params.get('next'));
    } catch {
      setBusy(false);
      setError('No pudimos abrir Google. Revisa tu conexión e inténtalo de nuevo.');
    }
  };

  return (
    <article className="section-hero account">
      <Helmet>
        <title>Ingresar | UniCali</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container account__grid">
        <div className="account__copy">
          <p className="kicker">Tu cuenta UniCali</p>
          <h1 className="display account__title">Tu carrera, también <em>en la web</em>.</h1>
          <p className="page-lead">
            Es la misma cuenta de la app. Tu perfil, tu malla y tu biblioteca te esperan aquí,
            sin instalar nada.
          </p>
          <ul className="account__unis" aria-label="Universidades">
            {HOME_UNIVERSITIES.map((u) => (
              <li key={u.slug} className="chip chip--s chip--logo">
                <img className="uni-logo uni-logo--xs" src={universityLogoPath(u.slug) ?? ''} alt="" width={18} height={18} />
                {u.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="account__card card card--glass">
          <p className="kicker">Entra o crea tu cuenta</p>
          <h2 className="account__card-title">Continúa con tu correo institucional</h2>
          <button type="button" className="btn btn--google" onClick={start} disabled={busy} aria-busy={busy}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
              <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
            </svg>
            {busy ? 'Abriendo Google…' : 'Continuar con Google'}
          </button>
          {error ? <p className="account__error" role="alert">{error}</p> : null}
          <div className="or-divider" role="separator"><span>o con tu correo</span></div>
          <EmailAccess next={params.get('next')} />
          <ul className="account__notes">
            <li>Usa el correo de tu universidad: así sabemos de qué campus eres.</li>
            <li>¿Primera vez? Después te pediremos tu apodo y tu carrera, y listo.</li>
          </ul>
          <p className="account__legal">
            Al continuar aceptas los <a href="/terminos">Términos</a> y la <a href="/privacidad">Política de privacidad</a>.
          </p>
        </div>
      </div>
    </article>
  );
}

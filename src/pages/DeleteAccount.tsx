import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  DELETION_COMMENT_MAX, DELETION_REASONS, alternativeFor, farewellFor, parseDeletionDraft,
  type DeletionDraft, type DeletionReasonCode,
} from '../domain/AccountDeletion';

/**
 * /eliminar-cuenta — recurso público que pide Google Play Y, con sesión, el flujo de
 * eliminación en autoservicio (CAMBIO-0085). Antes era un correo a soporte.
 *
 * Estándar de las grandes plataformas: motivo opcional → qué se elimina → confirmar
 * (volver a entrar si la sesión es vieja) → despedida. Texto llano, sin tecnicismos.
 * supabase-js se carga solo si hay una sesión guardada: la página pública no lo paga.
 */

const DRAFT_KEY = 'unicali-deletion-draft';
const SUPPORT_MAILTO = 'mailto:soporte@unicali.app?subject=No%20puedo%20entrar%20para%20eliminar%20mi%20cuenta%20UniCali';

const WHAT_GOES = [
  'Tu perfil, tu foto y tu apodo',
  'Tus notas, tu historial y tu lugar en el ranking',
  'Tus publicaciones, comentarios y reacciones',
  'Tus materiales de la Biblioteca y tus tokens',
  'Tus reseñas de docentes y lo que guardaste',
];

type Step = 'survey' | 'review' | 'reauth' | 'deleting' | 'done';
type Account = { uid: string; email: string };

export default function DeleteAccount() {
  const [account, setAccount] = useState<Account | null | 'checking'>('checking');
  const [step, setStep] = useState<Step>('survey');
  const [reason, setReason] = useState<DeletionReasonCode | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { hasStoredSession, currentAccount } = await import('../data/webAuth');
      if (!hasStoredSession()) { if (alive) setAccount(null); return; }
      const acc = await currentAccount().catch(() => null);
      if (!alive) return;
      setAccount(acc);
      // ¿Vuelve de confirmar que es ella? Se recupera lo que ya había escrito.
      let draft: DeletionDraft | null = null;
      try { draft = parseDeletionDraft(sessionStorage.getItem(DRAFT_KEY)); sessionStorage.removeItem(DRAFT_KEY); } catch { /* sin storage */ }
      if (draft && acc) {
        if (draft.uid === acc.uid) {
          setReason(draft.reason);
          setComment(draft.comment);
          setStep('review');
          setNote('Listo, ya confirmaste que eres tú.');
        } else {
          setNote('Entraste con otra cuenta. Revisa el correo de abajo antes de seguir.');
        }
      }
    })().catch(() => alive && setAccount(null));
    return () => { alive = false; };
  }, []);

  const confirm = async () => {
    if (account === 'checking' || !account || step === 'deleting') return;
    setStep('deleting');
    setError(null);
    const { deleteMyAccount, currentAccount } = await import('../data/webAuth');
    const outcome = await deleteMyAccount(reason, comment);
    switch (outcome) {
      case 'done':
        setStep('done');
        return;
      case 'reauth':
        setStep('reauth');
        return;
      case 'no_account': {
        // Pudo haber terminado en un intento anterior que no respondió: si ya no hay cuenta, se eliminó.
        const still = await currentAccount().catch(() => null);
        setStep(still ? 'review' : 'done');
        if (still) setError('Esta sesión no tiene una cuenta que eliminar.');
        return;
      }
      case 'admin':
        setStep('review');
        setError('Esta cuenta tiene un rol de administración. Pide que te lo retiren antes de eliminarla.');
        return;
      default:
        setStep('review');
        setError('No pudimos eliminar tu cuenta. No se borró nada, así que puedes intentarlo otra vez en un momento.');
    }
  };

  const reauth = async () => {
    if (account === 'checking' || !account) return;
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ uid: account.uid, reason, comment })); } catch { /* sin storage */ }
    const { signOut } = await import('../data/webAuth');
    await signOut().catch(() => {});
    window.location.assign('/ingresar?next=/eliminar-cuenta');
  };

  return (
    <article className="section-hero account">
      <Helmet>
        <title>Eliminar tu cuenta | UniCali</title>
        <meta name="description" content="Elimina tu cuenta de UniCali y todos tus datos, en el momento, desde la app o desde aquí." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.unicali.app/eliminar-cuenta" />
        <meta property="og:title" content="Eliminar tu cuenta | UniCali" />
        <meta property="og:description" content="Elimina tu cuenta de UniCali y todos tus datos, en el momento." />
        <meta property="og:url" content="https://www.unicali.app/eliminar-cuenta" />
        <meta property="og:type" content="website" />
      </Helmet>
      <div className="container account__narrow">
        {/* Mientras se comprueba la sesión (y en el HTML prerenderizado, que es lo que leen
            Google Play y los buscadores) se muestra la explicación pública, nunca un spinner. */}
        {account === 'checking' || account === null ? (
          <PublicInfo />
        ) : step === 'done' ? (
          <section key="done" className="account__card card card--glass del-swap" aria-live="polite" style={{ textAlign: 'center' }}>
            <h1 className="account__card-title">{farewellFor(reason).title}</h1>
            <p className="del-lead">{farewellFor(reason).body}</p>
            <div className="del-actions"><a className="btn btn--primary" href={farewellFor(reason).href}>{farewellFor(reason).action}</a></div>
          </section>
        ) : step === 'survey' ? (
          <section key="survey" className="account__card card card--glass del-swap">
            <p className="del-step">Paso 1 de 2</p>
            <h1 className="account__card-title">¿Por qué te vas?</h1>
            <p className="del-lead">
              Sentimos que quieras irte. Contarnos el motivo es opcional y nos ayuda a mejorar. Tu respuesta no se
              guarda con tu nombre.
            </p>
            {note ? <p className="del-status" role="status">{note}</p> : null}
            <fieldset className="del-options">
              <legend className="visually-hidden">Motivo (opcional)</legend>
              {DELETION_REASONS.map((r) => {
                const on = reason === r.code;
                const text = on ? alternativeFor(r.code) : null;
                return (
                  <div key={r.code} className={`del-option${on ? ' is-on' : ''}`}>
                    <label>
                      <input type="radio" name="reason" value={r.code} checked={on}
                             onChange={() => setReason(r.code)}
                             onClick={() => { if (on) setReason(null); }} />
                      {r.label}
                    </label>
                    <div className="del-option__note" aria-live="polite"><p>{text ?? ''}</p></div>
                  </div>
                );
              })}
            </fieldset>
            <textarea className="del-textarea" aria-label="Cuéntanos más, si quieres" placeholder="Cuéntanos más, si quieres"
                      maxLength={DELETION_COMMENT_MAX} value={comment} onChange={(e) => setComment(e.target.value)} />
            <div className="del-actions">
              <button type="button" className="btn btn--primary" onClick={() => { setStep('review'); setError(null); }}>Continuar</button>
              <a className="btn btn--ghost" href="/perfil">Mejor no, conservar mi cuenta</a>
            </div>
          </section>
        ) : step === 'reauth' ? (
          <section key="reauth" className="account__card card card--glass del-swap">
            <h1 className="account__card-title">Confirma que eres tú</h1>
            <p className="del-lead">
              Por seguridad, vuelve a entrar con tu cuenta. Al volver, seguirás aquí con lo que ya escribiste.
            </p>
            <div className="del-actions">
              <button type="button" className="btn btn--primary" onClick={reauth}>Volver a entrar</button>
              <a className="btn btn--ghost" href="/perfil">Mejor no, conservar mi cuenta</a>
            </div>
          </section>
        ) : (
          <section key="review" className="account__card card card--glass del-swap">
            <p className="del-step">Paso 2 de 2</p>
            <h1 className="account__card-title">Esto es lo que se borrará</h1>
            <p className="del-lead">Se borra en ese mismo momento y no se puede deshacer.</p>
            {note ? <p className="del-status" role="status">{note}</p> : null}
            <ul className="del-list">
              {WHAT_GOES.map((w) => <li key={w}>{w}</li>)}
            </ul>
            <ul className="del-notes">
              <li>Si algún día quieres volver, puedes crear una cuenta nueva con el mismo correo.</li>
              <li>Te enviaremos un correo a <strong>{account.email}</strong> para confirmarlo.</li>
            </ul>
            {error ? <p className="del-banner" role="alert">{error}</p> : null}
            <div className="del-actions">
              <button type="button" className="btn btn--danger" onClick={confirm} disabled={step === 'deleting'}
                      aria-busy={step === 'deleting'}>
                {step === 'deleting' ? 'Eliminando…' : 'Eliminar mi cuenta'}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => { setStep('survey'); setError(null); }}
                      disabled={step === 'deleting'}>Volver</button>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
/** Sin sesión: lo que pide Play (cómo eliminar, qué se borra) en lenguaje llano. */
function PublicInfo() {
  return (
    <section className="account__card card card--glass">
      <h1 className="account__card-title">Eliminar tu cuenta de UniCali</h1>
      <p className="del-lead">
        Puedes eliminarla tú mismo cuando quieras. En la app está en Términos y Privacidad, en «Eliminar cuenta y datos».
        También puedes hacerlo aquí, entrando con tu cuenta.
      </p>
      <div className="del-actions">
        <a className="btn btn--primary" href="/ingresar?next=/eliminar-cuenta">Entrar para eliminarla</a>
      </div>
      <h2 className="account__card-title" style={{ fontSize: '1.15rem', marginTop: '1.2rem' }}>Qué se borra</h2>
      <ul className="del-list">
        {WHAT_GOES.map((w) => <li key={w}>{w}</li>)}
      </ul>
      <ul className="del-notes">
        <li>Se borra todo en ese mismo momento y no se puede deshacer.</li>
        <li>Si nos cuentas por qué te vas, guardamos solo ese motivo y no lo guardamos con tu nombre.</li>
        <li>Puedes volver cuando quieras creando una cuenta nueva con el mismo correo.</li>
        <li>Lo que hayas descargado en tu teléfono o subido a otros servicios, como tu Google Drive, tienes que borrarlo desde allí.</li>
      </ul>
      <p className="account__legal">
        ¿No puedes entrar a tu cuenta? <a href={SUPPORT_MAILTO}>Escríbenos</a> desde el correo de tu cuenta y la
        eliminamos por ti. Más detalles en la <Link to="/privacidad">Política de Privacidad</Link>.
      </p>
    </section>
  );
}
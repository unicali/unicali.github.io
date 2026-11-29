import { useState } from 'react';
import {
  emailProblemText, EmailAuthError, finishPasswordReset, MIN_PASSWORD, resendRegistrationCode, signInWithEmail,
  startEmailRegistration, startPasswordReset, verifyRegistrationCode, type EmailAuthProblem,
} from '../../data/emailAuth';
import { decideAfterSession } from '../../data/webAuth';
import { outcomeMessage } from './accountCopy';

type Mode = 'login' | 'register' | 'code' | 'forgot' | 'reset';

/**
 * Entrar o crear cuenta con el correo de la universidad (como la app).
 * Al terminar, la misma decisión que Google: perfil → `next`, sin perfil → /registro.
 */
export default function EmailAccess({ next }: { next: string | null }) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const go = (m: Mode) => { setMode(m); setProblem(null); setInfo(null); setCode(''); };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await fn();
    } catch (err) {
      setProblem(emailProblemText(err instanceof EmailAuthError ? err.problem : 'network' as EmailAuthProblem));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    const o = await decideAfterSession(next);
    if (o.kind === 'signed_in') window.location.assign(o.next);
    else if (o.kind === 'needs_registration') window.location.assign(`/registro?next=${encodeURIComponent(o.next)}`);
    else setProblem(outcomeMessage(o).body);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'login') void run(async () => { await signInWithEmail(email, password); await finish(); });
    if (mode === 'register') void run(async () => {
      const r = await startEmailRegistration(email, password);
      setMode('code');
      setInfo(`Te enviamos un código a ${email.trim().toLowerCase()}${r.university ? ` (${r.university})` : ''}. Revisa también la carpeta de spam.`);
    });
    if (mode === 'code') void run(async () => { await verifyRegistrationCode(email, code); await finish(); });
    if (mode === 'forgot') void run(async () => {
      await startPasswordReset(email);
      setMode('reset');
      setInfo(`Si ${email.trim().toLowerCase()} tiene cuenta, te llegó un código. Escríbelo con tu nueva contraseña.`);
    });
    if (mode === 'reset') void run(async () => { await finishPasswordReset(email, code, password); await finish(); });
  };

  const needsPassword = mode === 'login' || mode === 'register' || mode === 'reset';
  const needsCode = mode === 'code' || mode === 'reset';

  return (
    <form className="email-access" onSubmit={submit} noValidate>
      {mode === 'login' || mode === 'register' ? (
        <div className="segmented" role="tablist" aria-label="Entrar o crear cuenta">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-on' : ''} onClick={() => go('login')}>Entrar</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'is-on' : ''} onClick={() => go('register')}>Crear cuenta</button>
        </div>
      ) : null}

      {info ? <p className="email-access__info" aria-live="polite">{info}</p> : null}

      <label className="field">
        <span className="field__label">Correo de tu universidad</span>
        <input className="field__input" type="email" autoComplete="email" inputMode="email" value={email}
               onChange={(e) => setEmail(e.target.value)} placeholder="tu.usuario@universidad.edu.pe"
               readOnly={mode === 'code' || mode === 'reset'} required />
      </label>

      {needsCode ? (
        <label className="field">
          <span className="field__label">Código del correo</span>
          <input className="field__input email-access__code" inputMode="numeric" autoComplete="one-time-code" value={code}
                 onChange={(e) => setCode(e.target.value.replace(/[^\d\s]/g, '').slice(0, 12))} placeholder="12345678" required />
        </label>
      ) : null}

      {needsPassword ? (
        <label className="field">
          <span className="field__label">{mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'}</span>
          <input className="field__input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? undefined : MIN_PASSWORD} required />
          {mode !== 'login' ? <span className="field__help">Al menos {MIN_PASSWORD} caracteres.</span> : null}
        </label>
      ) : null}

      {problem ? <p className="account__error" role="alert">{problem}</p> : null}

      <button type="submit" className="btn btn--primary register__submit" disabled={busy} aria-busy={busy}>
        {busy ? 'Un momento…'
          : mode === 'login' ? 'Entrar'
          : mode === 'register' ? 'Enviarme el código'
          : mode === 'code' ? 'Confirmar mi correo'
          : mode === 'forgot' ? 'Enviarme un código'
          : 'Cambiar contraseña y entrar'}
      </button>

      <div className="email-access__links">
        {mode === 'login' ? <button type="button" className="link-btn" onClick={() => go('forgot')}>Olvidé mi contraseña</button> : null}
        {mode === 'code' ? (
          <button type="button" className="link-btn" disabled={busy}
                  onClick={() => void run(async () => { await resendRegistrationCode(email); setInfo('Te enviamos un código nuevo.'); })}>
            Reenviar el código
          </button>
        ) : null}
        {mode !== 'login' && mode !== 'register' ? <button type="button" className="link-btn" onClick={() => go('login')}>Volver</button> : null}
      </div>
    </form>
  );
}

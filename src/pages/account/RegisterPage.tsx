import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import {
  getRegistrationContext, isNicknameAvailable, NICKNAME_RULE, registerProfile, RegisterError, searchCareers,
  type CareerOption, type RegisterProblem, type RegistrationContext,
} from '../../data/registration';
import { safeNextPath } from '../../domain/Session';

/** Texto para cada rechazo tipado. Switch exhaustivo. */
function problemText(p: RegisterProblem, codeLabel: string): string {
  switch (p) {
    case 'nickname_taken': return 'Ese apodo ya lo usa otra persona. Prueba con otro.';
    case 'nickname_reserved': return 'Ese apodo no está disponible. Prueba con otro.';
    case 'nickname_format': return 'El apodo debe tener de 3 a 20 letras, números o _.';
    case 'code_taken': return `Ese ${codeLabel} ya está registrado en tu universidad. Revísalo, y si es el tuyo escríbenos.`;
    case 'code_invalid': return `Revisa tu ${codeLabel}: no tiene el formato de tu universidad.`;
    case 'code_required': return `Escribe tu ${codeLabel}.`;
    case 'not_allowed': return 'Tu cuenta no está habilitada para registrarse. Usa tu correo institucional.';
    case 'already_registered': return 'Ya tienes cuenta. Te llevamos a la app.';
    case 'invalid_data': return 'Revisa los datos: hay algo con un formato que no es válido.';
    case 'network': return 'No pudimos crear tu cuenta ahora. Inténtalo en un momento.';
  }
}

/**
 * /registro — completar la cuenta desde la web (después de «Continuar con Google»).
 * Mismo camino y mismas reglas que la app; la base tiene la última palabra.
 */
export default function RegisterPage() {
  const [params] = useSearchParams();
  const next = safeNextPath(params.get('next') ?? '/inicio');
  const [ctx, setCtx] = useState<RegistrationContext | null | 'loading'>('loading');
  const [nickname, setNickname] = useState('');
  const [nickState, setNickState] = useState<'idle' | 'checking' | 'free' | 'taken' | 'format'>('idle');
  const [realName, setRealName] = useState('');
  const [careerText, setCareerText] = useState('');
  const [career, setCareer] = useState<CareerOption | null>(null);
  const [options, setOptions] = useState<CareerOption[]>([]);
  const [showOptions, setShowOptions] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<RegisterProblem | null>(null);
  const careerTimer = useRef(0);

  useEffect(() => {
    getRegistrationContext().then((c) => {
      if (!c) { window.location.replace(`/ingresar?next=${encodeURIComponent(next)}`); return; }
      setCtx(c);
      setRealName(c.suggestedName);
    }).catch(() => setCtx(null));
  }, [next]);

  // Apodo: respuesta inmediata (formato en el equipo, disponibilidad en el servidor).
  useEffect(() => {
    const n = nickname.trim();
    if (!n) { const id = window.setTimeout(() => setNickState('idle'), 0); return () => window.clearTimeout(id); }
    if (!NICKNAME_RULE.test(n)) { const id = window.setTimeout(() => setNickState('format'), 0); return () => window.clearTimeout(id); }
    let alive = true;
    const id = window.setTimeout(async () => {
      setNickState('checking');
      const ok = await isNicknameAvailable(n);
      if (alive) setNickState(ok === null ? 'idle' : ok ? 'free' : 'taken');
    }, 400);
    return () => { alive = false; window.clearTimeout(id); };
  }, [nickname]);

  const onCareerType = (v: string) => {
    setCareerText(v);
    setCareer(null);
    setShowOptions(true);
    window.clearTimeout(careerTimer.current);
    careerTimer.current = window.setTimeout(async () => setOptions(await searchCareers(v)), 250);
  };

  if (ctx === 'loading') {
    return <article className="section-hero account"><div className="container account__narrow">
      <div className="account__card card card--glass"><span className="search__spinner account__spinner" aria-hidden="true" /></div>
    </div></article>;
  }
  if (ctx === null) {
    return <article className="section-hero account"><div className="container account__narrow">
      <div className="account__card card card--glass" role="alert">
        <h1 className="account__card-title">No pudimos preparar tu registro</h1>
        <p className="page-lead">Inténtalo de nuevo en unos minutos.</p>
        <a className="btn btn--primary" href="/ingresar">Volver</a>
      </div></div></article>;
  }

  const codeLabel = ctx.university?.codeLabel ?? 'código de estudiante';
  const chosenCareer: CareerOption | null = career ?? (careerText.trim() ? { name: careerText.trim(), programId: null, faculty: null } : null);
  const canSubmit = nickState === 'free' && realName.trim().length >= 2 && !!chosenCareer && (!ctx.university?.codeRequired || code.trim().length > 0) && !busy;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !chosenCareer) return;
    setBusy(true);
    setProblem(null);
    try {
      await registerProfile({ nickname, realName, career: chosenCareer, code, avatarUrl: ctx.avatarUrl });
      window.location.assign(next);
    } catch (err) {
      const p = err instanceof RegisterError ? err.problem : 'network';
      if (p === 'already_registered') { window.location.assign(next); return; }
      setProblem(p);
      if (p === 'nickname_taken' || p === 'nickname_reserved') setNickState('taken');
      setBusy(false);
    }
  };

  return (
    <article className="section-hero account">
      <Helmet>
        <title>Crea tu cuenta | UniCali</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="container account__narrow">
        <form className="account__card card card--glass register" onSubmit={submit} noValidate>
          <p className="kicker">Crea tu cuenta{ctx.university ? ` · ${ctx.university.shortName}` : ''}</p>
          <h1 className="account__card-title">Un último paso</h1>
          {ctx.email ? <p className="page-lead">Entraste como <strong>{ctx.email}</strong>.</p> : null}

          <label className="field">
            <span className="field__label">Apodo</span>
            <input className="field__input" value={nickname} onChange={(e) => setNickname(e.target.value)}
                   maxLength={20} autoComplete="nickname" placeholder="como te verán en UniCali" required
                   aria-describedby="nick-help" aria-invalid={nickState === 'taken' || nickState === 'format'} />
            <span id="nick-help" className={`field__help field__help--${nickState}`} aria-live="polite">
              {nickState === 'checking' ? 'Comprobando…'
                : nickState === 'free' ? '✓ Disponible'
                : nickState === 'taken' ? 'Ya está en uso'
                : nickState === 'format' ? 'De 3 a 20 letras, números o _'
                : 'De 3 a 20 letras, números o _'}
            </span>
          </label>

          <label className="field">
            <span className="field__label">Tu nombre</span>
            <input className="field__input" value={realName} onChange={(e) => setRealName(e.target.value)}
                   maxLength={80} autoComplete="name" required />
          </label>

          <div className="field field--options">
            <label className="field__label" htmlFor="career">Carrera</label>
            <input id="career" className="field__input" value={career?.name ?? careerText}
                   onChange={(e) => onCareerType(e.target.value)} onFocus={() => { setShowOptions(true); if (!options.length) searchCareers('').then(setOptions); }}
                   onBlur={() => window.setTimeout(() => setShowOptions(false), 150)}
                   maxLength={120} placeholder="Busca tu carrera" autoComplete="off" required />
            {showOptions && (options.length > 0 || careerText.trim()) ? (
              <ul className="field__options" role="listbox" aria-label="Carreras">
                {options.slice(0, 8).map((o) => (
                  <li key={`${o.name}-${o.programId ?? ''}`} role="option" aria-selected={career?.name === o.name}
                      onMouseDown={(e) => { e.preventDefault(); setCareer(o); setCareerText(o.name); setShowOptions(false); }}>
                    <span>{o.name}</span>{o.faculty ? <small>{o.faculty}</small> : null}
                  </li>
                ))}
                {careerText.trim() && !options.some((o) => o.name.toLowerCase() === careerText.trim().toLowerCase()) ? (
                  <li role="option" aria-selected={false}
                      onMouseDown={(e) => { e.preventDefault(); setCareer({ name: careerText.trim(), programId: null, faculty: null }); setShowOptions(false); }}>
                    <span>Usar «{careerText.trim()}»</span>
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>

          <label className="field">
            <span className="field__label">{codeLabel}{ctx.university?.codeRequired ? '' : ' (opcional)'}</span>
            <input className="field__input" value={code} onChange={(e) => setCode(e.target.value)}
                   maxLength={24} autoComplete="off" inputMode="text" />
          </label>

          {problem ? <p className="account__error" role="alert">{problemText(problem, codeLabel)}</p> : null}

          <button type="submit" className="btn btn--primary register__submit" disabled={!canSubmit} aria-busy={busy}>
            {busy ? 'Creando tu cuenta…' : 'Crear mi cuenta'}
          </button>
          <p className="account__legal">
            Al crear tu cuenta aceptas los <a href="/terminos">Términos</a> y la <a href="/privacidad">Política de privacidad</a>.
          </p>
        </form>
      </div>
    </article>
  );
}

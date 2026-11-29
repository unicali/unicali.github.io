import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { hasStoredSession } from '../../data/webAuth';
import {
  GROUP_RULE, loadCourseSuggestions, loadQuota, MAX_PDF_BYTES, searchCourses, UPLOAD_KINDS, uploadMaterial,
  UploadError, type CourseOption, type UploadProblem, type UploadQuota,
} from '../../data/libraryUpload';
import { UI_PATHS } from '../../lib/icons';
import Icon from '../../ui/Icon';

function problemText(p: UploadProblem): string {
  switch (p) {
    case 'not_pdf': return 'Solo se pueden subir archivos PDF.';
    case 'too_large': return 'El PDF puede pesar hasta 50 MB.';
    case 'duplicate': return 'Ese archivo ya está en la biblioteca. ¡Gracias igual!';
    case 'quota': return 'Llegaste a tu límite de subidas de hoy. Vuelve mañana.';
    case 'flood': return 'Demasiados intentos seguidos. Espera unos minutos.';
    case 'invalid': return 'Revisa los datos del material: alguno no tiene el formato correcto.';
    case 'expired': return 'La subida tardó demasiado. Vuelve a intentarlo.';
    case 'incomplete': return 'El archivo llegó incompleto. Vuelve a intentarlo.';
    case 'not_member': return 'Necesitas tu cuenta UniCali completa para subir materiales.';
    case 'network': return 'No se pudo subir. Revisa tu conexión e inténtalo de nuevo.';
  }
}

const SEMESTERS: Array<{ id: 'A' | 'B' | 'V'; label: string }> = [
  { id: 'A', label: 'Primer semestre' }, { id: 'B', label: 'Segundo semestre' }, { id: 'V', label: 'Verano' },
];

const fmtMb = (n: number) => `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;

/**
 * /subir — compartir un PDF en la biblioteca desde la web. Mismo camino que la
 * app (create-upload-intent → R2 → confirm-upload). Sin cuenta, se pide entrar.
 */
export default function UploadPage() {
  const signedIn = Boolean(hasStoredSession());
  const now = new Date();
  const [file, setFile] = useState<File | null>(null);
  const [suggestions, setSuggestions] = useState<CourseOption[]>([]);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<CourseOption[]>([]);
  const [course, setCourse] = useState<CourseOption | null>(null);
  const [freeName, setFreeName] = useState<string | null>(null);
  const [kind, setKind] = useState('exam');
  const [number, setNumber] = useState<number | null>(1);
  const [solutions, setSolutions] = useState(false);
  const [year, setYear] = useState(now.getFullYear());
  const [semester, setSemester] = useState<'A' | 'B' | 'V' | ''>(now.getMonth() < 7 ? 'A' : 'B');
  const [topic, setTopic] = useState('');
  const [group, setGroup] = useState('');
  const [quota, setQuota] = useState<UploadQuota | null>(null);
  const [stage, setStage] = useState<string | null>(null);
  const [problem, setProblem] = useState<UploadProblem | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!signedIn) return;
    loadCourseSuggestions().then(setSuggestions).catch(() => undefined);
    loadQuota().then(setQuota).catch(() => undefined);
  }, [signedIn]);

  useEffect(() => {
    if (query.trim().length < 2) return;
    let alive = true;
    const id = window.setTimeout(() => { searchCourses(query).then((r) => { if (alive) setFound(r); }); }, 250);
    return () => { alive = false; window.clearTimeout(id); };
  }, [query]);

  if (!signedIn) {
    return (
      <article className="section-hero account">
        <Helmet><title>Subir material | UniCali</title><meta name="robots" content="noindex, nofollow" /></Helmet>
        <div className="container account__narrow">
          <div className="account__card card card--glass">
            <p className="kicker">Biblioteca</p>
            <h1 className="account__card-title">Entra para compartir tus materiales</h1>
            <p className="page-lead">Sube exámenes, prácticas y apuntes de tus cursos y ayuda a tu escuela.</p>
            <a className="btn btn--primary" href="/ingresar?next=/subir">Entrar o crear mi cuenta</a>
          </div>
        </div>
      </article>
    );
  }

  const kindInfo = UPLOAD_KINDS.find((k) => k.id === kind);
  const groupOk = !group || GROUP_RULE.test(group);
  const busy = stage !== null;
  const ready = !!file && (!!course || !!freeName?.trim()) && groupOk && !busy && (quota?.remaining ?? 1) > 0;
  const shownCourses = query.trim().length >= 2 ? found : suggestions.slice(0, 8);

  const pick = (f: File | undefined) => {
    setProblem(null);
    if (!f) return;
    if (f.type && f.type !== 'application/pdf') { setProblem('not_pdf'); return; }
    if (f.size > MAX_PDF_BYTES) { setProblem('too_large'); return; }
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !file) return;
    setProblem(null);
    try {
      const res = await uploadMaterial({
        file, kind, assessmentNumber: kindInfo?.numbered ? number : null, hasSolutions: solutions,
        academicPeriod: semester ? `${year}-${semester}` : null, groupCode: group || null, topic: topic || null,
        course: course ? { planCourseId: course.planCourseId } : { freeName: freeName ?? '' },
      }, (s, p) => setStage(s === 'hash' ? 'Preparando…' : s === 'upload' ? `Subiendo ${Math.round(p * 100)} %` : 'Revisando el archivo…'));
      setDone(res.title ?? file.name);
      loadQuota().then(setQuota).catch(() => undefined);
    } catch (err) {
      setProblem(err instanceof UploadError ? err.problem : 'network');
    } finally {
      setStage(null);
    }
  };

  if (done) {
    return (
      <article className="section-hero account">
        <Helmet><title>Material publicado | UniCali</title><meta name="robots" content="noindex, nofollow" /></Helmet>
        <div className="container account__narrow">
          <div className="account__card card card--glass">
            <p className="kicker">¡Gracias!</p>
            <h1 className="account__card-title">Tu material ya está en la biblioteca</h1>
            <p className="page-lead">«{done}» ya lo pueden encontrar tus compañeros.</p>
            <div className="cta-row">
              <button type="button" className="btn btn--primary" onClick={() => { setDone(null); setFile(null); setTopic(''); }}>Subir otro</button>
              <a className="btn btn--ghost" href="/biblioteca">Ir a la biblioteca</a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="section-hero">
      <Helmet><title>Subir material | UniCali</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      <div className="container upload">
        <p className="kicker">Biblioteca</p>
        <h1 className="display library__title">Comparte un material</h1>
        <p className="page-lead">
          Exámenes, prácticas o apuntes en PDF.{quota ? ` Hoy puedes subir ${quota.remaining} más.` : ''}
        </p>

        <form className="upload__form" onSubmit={submit}>
          {/* 1. Archivo */}
          <div
            className={`dropzone${file ? ' dropzone--ready' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
          >
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
            <span className="dropzone__icon"><Icon d={UI_PATHS.upload} size={26} /></span>
            {file ? (
              <span className="dropzone__text"><strong>{file.name}</strong> · {fmtMb(file.size)}</span>
            ) : (
              <span className="dropzone__text">Arrastra tu PDF aquí o</span>
            )}
            <button type="button" className="btn btn--ghost btn--s" onClick={() => fileRef.current?.click()} disabled={busy}>
              {file ? 'Cambiar archivo' : 'Elegir archivo'}
            </button>
          </div>

          {/* 2. Curso */}
          <fieldset className="upload__group">
            <legend className="field__label">¿De qué curso es?</legend>
            {course || freeName !== null && freeName.trim() && !query ? (
              <div className="upload__chosen">
                <span>
                  <strong>{course ? course.name : freeName}</strong>
                  {course ? <small> · {course.programName}{course.code ? ` · ${course.code}` : ''}</small> : <small> · escrito a mano</small>}
                </span>
                <button type="button" className="chip chip--s" onClick={() => { setCourse(null); setFreeName(null); }} disabled={busy}>Cambiar</button>
              </div>
            ) : (
              <>
                <input className="field__input" value={query} onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim().length < 2) setFound([]); }}
                       placeholder="Busca el curso: «cálculo», «microeconomía»…" maxLength={80} />
                <ul className="upload__courses">
                  {shownCourses.map((c) => (
                    <li key={c.planCourseId}>
                      <button type="button" className="row-link upload__course" onClick={() => { setCourse(c); setQuery(''); }}>
                        <span className="row-link__label">{c.name}<small>{c.programName}{c.reason === 'current' ? ' · este ciclo' : ''}</small></span>
                        <span className="row-link__count">{c.code}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {query.trim().length >= 2 ? (
                  <button type="button" className="chip chip--s" onClick={() => { setFreeName(query.trim()); setQuery(''); }}>
                    No está en la lista: usar «{query.trim()}»
                  </button>
                ) : null}
              </>
            )}
          </fieldset>

          {/* 3. Qué es */}
          <fieldset className="upload__group">
            <legend className="field__label">¿Qué es?</legend>
            <div className="filter-chips">
              {UPLOAD_KINDS.map((k) => (
                <button key={k.id} type="button" className={`chip chip--s${kind === k.id ? ' chip--active' : ''}`}
                        aria-pressed={kind === k.id} onClick={() => setKind(k.id)} disabled={busy}>{k.label}</button>
              ))}
            </div>
            <div className="upload__row">
              {kindInfo?.numbered ? (
                <label className="field">
                  <span className="field__label">Número</span>
                  <select className="field__input" value={number ?? ''} onChange={(e) => setNumber(e.target.value ? Number(e.target.value) : null)}>
                    <option value="">Sin número</option>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              ) : null}
              <label className="field">
                <span className="field__label">Año</span>
                <select className="field__input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                  {Array.from({ length: 8 }, (_, i) => now.getFullYear() - i).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field__label">Semestre</span>
                <select className="field__input" value={semester} onChange={(e) => setSemester(e.target.value as 'A' | 'B' | 'V' | '')}>
                  <option value="">No sé</option>
                  {SEMESTERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
            </div>
            <label className="composer__anon">
              <input type="checkbox" checked={solutions} onChange={(e) => setSolutions(e.target.checked)} />
              <span>Incluye las respuestas (solucionario)</span>
            </label>
          </fieldset>

          {/* 4. Opcional */}
          <div className="upload__row">
            <label className="field">
              <span className="field__label">Tema (opcional)</span>
              <input className="field__input" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder="Ej.: derivadas, oferta y demanda" />
            </label>
            <label className="field">
              <span className="field__label">Grupo (opcional)</span>
              <input className="field__input" value={group} onChange={(e) => setGroup(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                     maxLength={5} placeholder="Ej.: A" aria-invalid={!groupOk} />
            </label>
          </div>

          {problem ? <p className="account__error" role="alert">{problemText(problem)}</p> : null}
          {quota && quota.remaining <= 0 ? <p className="account__error">Ya usaste tus {quota.dailyLimit} subidas de hoy.</p> : null}

          <button type="submit" className="btn btn--primary register__submit" disabled={!ready} aria-busy={busy}>
            {stage ?? 'Publicar en la biblioteca'}
          </button>
          <p className="account__legal">
            Sube solo material que puedas compartir. Al publicar aceptas los <a href="/terminos">Términos</a>.
          </p>
        </form>
      </div>
    </article>
  );
}

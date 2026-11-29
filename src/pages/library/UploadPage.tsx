import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { hasStoredSession } from '../../data/webAuth';
import {
  DETAILS_MAX_CHARS, DETAILS_MAX_LINES, GROUP_RULE, loadCourseSuggestions, loadCurrentPeriod, loadQuickPicks, loadQuota,
  MAX_PDF_BYTES, periodLabel, recentPeriods, searchCourses, searchProfessors, UPLOAD_KINDS, uploadMaterial, UploadError,
  type CourseOption, type ProfessorOption, type QuickPick, type UploadProblem, type UploadQuota,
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

/** Las 6 categorías de la app, en su orden (material_facets.dart). «Otros» agrupa. */
const CATEGORIES: Array<{ id: string; label: string; kinds: string[] }> = [
  { id: 'exam', label: 'Examen', kinds: ['exam'] },
  { id: 'continuous', label: 'Continua', kinds: ['continuous_assessment'] },
  { id: 'notes', label: 'Apuntes', kinds: ['notes'] },
  { id: 'tif', label: 'TIF', kinds: ['tif'] },
  { id: 'assignment', label: 'Trabajo', kinds: ['assignment'] },
  { id: 'other', label: 'Otros', kinds: ['other', 'slides', 'lab', 'summary', 'syllabus', 'reading'] },
];
const NUMBERED = new Set(['exam', 'continuous_assessment', 'lab']); // CHECK assessment_number_kind
const kindLabelOf = (id: string) => UPLOAD_KINDS.find((k) => k.id === id)?.label ?? id;
const fmtMb = (n: number) => `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;

type Course = { kind: 'plan'; option: CourseOption } | { kind: 'free'; name: string };
type Professor = { kind: 'dir'; option: ProfessorOption } | { kind: 'free'; name: string };

/**
 * /subir — compartir un PDF. Mismo orden que la app (rediseño 2026-09-23):
 * lo más probable primero y un toque cuando ya sabemos la respuesta.
 *   1. archivo · 2. curso («Tus cursos» llena curso Y docente) · 3. qué es ·
 *   4. periodo (cuándo se tomó: el curso NO lo dice, un curso tiene exámenes de
 *   muchos años) · 5. docente y tips, opcionales.
 * Todo vale para cualquier universidad: periodo, docentes y cursos los resuelve
 * el servidor según la universidad de la persona.
 */
export default function UploadPage() {
  const signedIn = Boolean(hasStoredSession());
  const [file, setFile] = useState<File | null>(null);
  const [picks, setPicks] = useState<QuickPick[]>([]);
  const [suggestions, setSuggestions] = useState<CourseOption[]>([]);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<CourseOption[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [category, setCategory] = useState('exam');
  const [kind, setKind] = useState('exam');
  const [number, setNumber] = useState<number | null>(null);
  const [solutions, setSolutions] = useState(false);
  const [periods, setPeriods] = useState<string[]>([]);
  const [period, setPeriod] = useState<string | null>(null);
  const [profQuery, setProfQuery] = useState('');
  const [profFound, setProfFound] = useState<ProfessorOption[]>([]);
  const [professor, setProfessor] = useState<Professor | null>(null);
  const [group, setGroup] = useState('');
  const [topic, setTopic] = useState('');
  const [details, setDetails] = useState('');
  const [quota, setQuota] = useState<UploadQuota | null>(null);
  const [stage, setStage] = useState<string | null>(null);
  const [problem, setProblem] = useState<UploadProblem | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!signedIn) return;
    loadQuickPicks().then(setPicks).catch(() => undefined);
    loadCourseSuggestions().then(setSuggestions).catch(() => undefined);
    loadQuota().then(setQuota).catch(() => undefined);
    loadCurrentPeriod().then((p) => {
      const now = new Date();
      const cur = p ?? `${now.getFullYear()}-${now.getMonth() >= 7 ? 'B' : 'A'}`;
      setPeriods(recentPeriods(cur, 6));
      setPeriod((v) => v ?? cur);
    }).catch(() => undefined);
  }, [signedIn]);

  useEffect(() => {
    if (query.trim().length < 2) return;
    let alive = true;
    const id = window.setTimeout(() => { searchCourses(query).then((r) => { if (alive) setFound(r); }); }, 250);
    return () => { alive = false; window.clearTimeout(id); };
  }, [query]);

  useEffect(() => {
    if (profQuery.trim().length < 2) return;
    let alive = true;
    const id = window.setTimeout(() => { searchProfessors(profQuery).then((r) => { if (alive) setProfFound(r); }); }, 250);
    return () => { alive = false; window.clearTimeout(id); };
  }, [profQuery]);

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

  const numbered = NUMBERED.has(kind);
  const groupOk = !group || GROUP_RULE.test(group);
  const detailsOk = details.length <= DETAILS_MAX_CHARS && details.split('\n').length <= DETAILS_MAX_LINES;
  const busy = stage !== null;
  const ready = !!file && !!course && groupOk && detailsOk && !busy && (quota?.remaining ?? 1) > 0;
  const searching = query.trim().length >= 2;
  const cat = CATEGORIES.find((c) => c.id === category)!;

  const pickFile = (f: File | undefined) => {
    setProblem(null);
    if (!f) return;
    if (f.type && f.type !== 'application/pdf') { setProblem('not_pdf'); return; }
    if (f.size > MAX_PDF_BYTES) { setProblem('too_large'); return; }
    setFile(f);
  };

  const chooseCategory = (id: string) => {
    const c = CATEGORIES.find((x) => x.id === id)!;
    setCategory(id);
    setKind(c.kinds[0]);
    if (!NUMBERED.has(c.kinds[0])) setNumber(null);
  };

  // Un toque: curso, docente, grupo y periodo de tu historial.
  const applyPick = (p: QuickPick) => {
    setCourse(p.planCourseId
      ? { kind: 'plan', option: { planCourseId: p.planCourseId, code: '', name: p.courseName, programName: p.programName ?? '', year: null, term: null, reason: 'pick' } }
      : { kind: 'free', name: p.courseName });
    if (p.professorName) setProfessor(p.professorId ? { kind: 'dir', option: { id: p.professorId, name: p.professorName } } : { kind: 'free', name: p.professorName });
    if (p.groupCode) setGroup(p.groupCode);
    if (/^\d{4}-(A|B|V)$/.test(p.semester)) {
      setPeriod(p.semester);
      setPeriods((cur) => (cur.includes(p.semester) ? cur : [...cur, p.semester]));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !file || !course) return;
    setProblem(null);
    try {
      const res = await uploadMaterial({
        file, kind, assessmentNumber: numbered ? number : null, hasSolutions: solutions,
        academicPeriod: period, groupCode: numbered && group ? group : null, topic: topic || null,
        details: details || null,
        professor: professor ? (professor.kind === 'dir' ? { id: professor.option.id } : { name: professor.name }) : null,
        course: course.kind === 'plan' ? { planCourseId: course.option.planCourseId } : { freeName: course.name },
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
              <button type="button" className="btn btn--primary" onClick={() => { setDone(null); setFile(null); setTopic(''); setDetails(''); }}>Subir otro</button>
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
          <section className="upload__step">
            <h2 className="upload__title"><span className="upload__n">1</span>Tu archivo</h2>
            <div className={`dropzone${file ? ' dropzone--ready' : ''}`}
                 onDragOver={(e) => e.preventDefault()}
                 onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files[0]); }}>
              <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
              <span className="dropzone__icon"><Icon d={UI_PATHS.upload} size={26} /></span>
              <span className="dropzone__text">
                {file ? <><strong>{file.name}</strong> · {fmtMb(file.size)}</> : 'Arrastra tu PDF aquí o elígelo'}
              </span>
              <button type="button" className="btn btn--ghost btn--s" onClick={() => fileRef.current?.click()} disabled={busy}>
                {file ? 'Cambiar' : 'Elegir PDF'}
              </button>
            </div>
          </section>

          {/* 2. Curso */}
          <section className="upload__step">
            <h2 className="upload__title"><span className="upload__n">2</span>¿De qué curso es?</h2>
            {course ? (
              <div className="upload__chosen">
                <span>
                  <strong>{course.kind === 'plan' ? course.option.name : course.name}</strong>
                  <small>{course.kind === 'plan' ? ` · ${course.option.programName}` : ' · escrito a mano'}</small>
                  {professor ? <small> · con {professor.kind === 'dir' ? professor.option.name : professor.name}</small> : null}
                </span>
                <button type="button" className="chip chip--s" onClick={() => setCourse(null)} disabled={busy}>Cambiar</button>
              </div>
            ) : (
              <>
                {picks.length ? (
                  <>
                    <p className="upload__hint">Tus cursos · un toque llena curso y docente</p>
                    <ul className="pick-grid">
                      {picks.slice(0, 6).map((p, i) => (
                        <li key={`${p.courseName}-${p.professorName}-${i}`}>
                          <button type="button" className="pick" onClick={() => applyPick(p)}>
                            <span className="pick__course">{p.courseName}</span>
                            <span className="pick__meta">{[p.professorName, p.semester, p.groupCode ? `Grupo ${p.groupCode}` : null].filter(Boolean).join(' · ')}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <input className="field__input" value={query}
                       onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim().length < 2) setFound([]); }}
                       placeholder="Busca el curso: «cálculo», «microeconomía»…" maxLength={80} aria-label="Buscar curso" />
                {!searching && suggestions.length ? <p className="upload__hint">De tu plan</p> : null}
                <ul className="upload__courses">
                  {(searching ? found : suggestions.slice(0, 6)).map((c) => (
                    <li key={c.planCourseId}>
                      <button type="button" className="upload__course" onClick={() => { setCourse({ kind: 'plan', option: c }); setQuery(''); }}>
                        <span className="upload__course-name">{c.name}</span>
                        <span className="upload__course-meta">{[c.programName, c.reason === 'current' ? 'este ciclo' : null].filter(Boolean).join(' · ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {searching ? (
                  <button type="button" className="chip chip--s" onClick={() => { setCourse({ kind: 'free', name: query.trim().slice(0, 120) }); setQuery(''); }}>
                    No está en la lista: usar «{query.trim()}»
                  </button>
                ) : null}
              </>
            )}
          </section>

          {/* 3. Qué es */}
          <section className="upload__step">
            <h2 className="upload__title"><span className="upload__n">3</span>¿Qué es?</h2>
            <div className="pills pills--grid" role="radiogroup" aria-label="Tipo de material">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={category === c.id}
                        className={`pill-opt${category === c.id ? ' is-on' : ''}`} onClick={() => chooseCategory(c.id)} disabled={busy}>
                  {c.label}
                </button>
              ))}
            </div>
            {cat.kinds.length > 1 ? (
              <div className="pills" role="radiogroup" aria-label="Cuál">
                {cat.kinds.map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={kind === k}
                          className={`pill-opt pill-opt--s${kind === k ? ' is-on' : ''}`} onClick={() => setKind(k)}>{kindLabelOf(k)}</button>
                ))}
              </div>
            ) : null}
            {numbered ? (
              <>
                <p className="upload__hint">¿Cuál? (opcional)</p>
                <div className="pills" role="radiogroup" aria-label="Número">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={number === n}
                            className={`pill-opt pill-opt--s${number === n ? ' is-on' : ''}`} onClick={() => setNumber(number === n ? null : n)}>{n}.º</button>
                  ))}
                </div>
                <label className="upload__check">
                  <input type="checkbox" checked={solutions} onChange={(e) => setSolutions(e.target.checked)} />
                  <span>Trae las respuestas (solucionario)</span>
                </label>
              </>
            ) : null}
          </section>

          {/* 4. Periodo */}
          <section className="upload__step">
            <h2 className="upload__title"><span className="upload__n">4</span>¿De qué periodo es?</h2>
            <p className="upload__hint">Cuándo se tomó o se usó este material. El mismo curso tiene exámenes de muchos años.</p>
            <div className="pills pills--scroll" role="radiogroup" aria-label="Periodo">
              {periods.map((p, i) => (
                <button key={p} type="button" role="radio" aria-checked={period === p}
                        className={`pill-opt pill-opt--s${period === p ? ' is-on' : ''}`} onClick={() => setPeriod(p)}>
                  {periodLabel(p)}{i === 0 ? ' · actual' : ''}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={period === null}
                      className={`pill-opt pill-opt--s${period === null ? ' is-on' : ''}`} onClick={() => setPeriod(null)}>No sé</button>
            </div>
          </section>

          {/* 5. Opcional */}
          <section className="upload__step">
            <h2 className="upload__title"><span className="upload__n">5</span>Detalles <small>(opcional)</small></h2>
            <div className="upload__row">
              <div className="field field--options">
                <label className="field__label" htmlFor="prof">Docente</label>
                {professor ? (
                  <div className="upload__chosen upload__chosen--s">
                    <span>{professor.kind === 'dir' ? professor.option.name : professor.name}</span>
                    <button type="button" className="chip chip--s" onClick={() => setProfessor(null)}>Quitar</button>
                  </div>
                ) : (
                  <>
                    <input id="prof" className="field__input" value={profQuery} maxLength={80} autoComplete="off"
                           onChange={(e) => { setProfQuery(e.target.value); if (e.target.value.trim().length < 2) setProfFound([]); }}
                           placeholder="Nombre del docente" />
                    {profQuery.trim().length >= 2 ? (
                      <ul className="field__options" role="listbox" aria-label="Docentes">
                        {profFound.map((p) => (
                          <li key={p.id} role="option" aria-selected={false}
                              onMouseDown={(e) => { e.preventDefault(); setProfessor({ kind: 'dir', option: p }); setProfQuery(''); }}>
                            <span>{p.name}</span>
                          </li>
                        ))}
                        <li role="option" aria-selected={false}
                            onMouseDown={(e) => { e.preventDefault(); setProfessor({ kind: 'free', name: profQuery.trim().slice(0, 120) }); setProfQuery(''); }}>
                          <span>Usar «{profQuery.trim()}»</span>
                        </li>
                      </ul>
                    ) : null}
                  </>
                )}
              </div>
              <label className="field">
                <span className="field__label">Tema</span>
                <input className="field__input" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder="Ej.: derivadas" />
              </label>
              {numbered ? (
                <label className="field">
                  <span className="field__label">Grupo</span>
                  <input className="field__input" value={group} maxLength={5} placeholder="Ej.: A" aria-invalid={!groupOk}
                         onChange={(e) => setGroup(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
                </label>
              ) : null}
            </div>
            <label className="field">
              <span className="field__label">Tips para tus compañeros</span>
              <textarea className="field__input upload__tips" rows={3} value={details} maxLength={DETAILS_MAX_CHARS}
                        onChange={(e) => setDetails(e.target.value)} aria-invalid={!detailsOk}
                        placeholder={'Ej.: el profe anuló la pregunta 3.\nBajó puntos por no poner el procedimiento.'} />
              <span className="field__help">Lo que el archivo no dice. {DETAILS_MAX_CHARS - details.length} caracteres.</span>
            </label>
          </section>

          {problem ? <p className="account__error" role="alert">{problemText(problem)}</p> : null}
          {quota && quota.remaining <= 0 ? <p className="account__error">Ya usaste tus {quota.dailyLimit} subidas de hoy.</p> : null}

          <button type="submit" className="btn btn--primary register__submit" disabled={!ready} aria-busy={busy}>
            {stage ?? (!file ? 'Elige tu PDF' : !course ? 'Elige el curso' : 'Publicar en la biblioteca')}
          </button>
          <p className="account__legal">
            Sube solo material que puedas compartir. Al publicar aceptas los <a href="/terminos">Términos</a>.
          </p>
        </form>
      </div>
    </article>
  );
}

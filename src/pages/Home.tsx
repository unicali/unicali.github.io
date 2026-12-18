import React, { useState, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import { HOME_UNIVERSITIES, universityLogoPath } from '../data/universityLogos';

const PrivacyPhone = React.lazy(() => import('../components/PrivacyPhone'));

const isTouch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const Home: React.FC = () => {
  const [formState, setFormState] = useState<{
    submitting: boolean;
    succeeded: boolean;
    errors: string | null;
  }>({
    submitting: false,
    succeeded: false,
    errors: null,
  });

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormState({ submitting: true, succeeded: false, errors: null });
    
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('https://formspree.io/f/xeevvvze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        setFormState({ submitting: false, succeeded: true, errors: null });
      } else {
        const errorData = await response.json();
        setFormState({ submitting: false, succeeded: false, errors: errorData.errors || 'Error en el envío.' });
      }
    } catch {
      setFormState({ submitting: false, succeeded: false, errors: 'Ocurrió un error de red.' });
    }
  };

  return (
    <>
      <Helmet>
        <title>UniCali | Notas, malla curricular y exámenes pasados de tu universidad</title>
        <meta name="description" content="Con UniCali sacas el promedio de cada curso y la nota que te falta para aprobar. También ves tu malla y bajas exámenes pasados de la UNSA Arequipa, gratis." />
        <link rel="canonical" href="https://www.unicali.app/" />

        <meta property="og:title" content="UniCali | Notas, malla curricular y exámenes pasados de tu universidad" />
        <meta property="og:description" content="Saca el promedio de tu curso y la nota que te falta para aprobar. También ves tu malla y bajas exámenes pasados." />
        <meta property="og:url" content="https://www.unicali.app/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:image" content="https://www.unicali.app/og-image.png" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="UniCali | Notas, malla curricular y exámenes pasados de tu universidad" />
        <meta name="twitter:description" content="Saca el promedio de tu curso y la nota que te falta para aprobar. También ves tu malla y bajas exámenes pasados." />
        <meta name="twitter:image" content="https://www.unicali.app/og-image.png" />
      </Helmet>

      {/* Hero — STODUKO: kicker mono, titular editorial, CTA en píldora */}
      <section className="section-hero home-hero">
        <div className="container home-hero__grid">
          <div className="home-hero__copy">
            {/* El H1 dice qué hay en la página con las palabras que se buscan. «Tu carrera,
                en orden» se queda como frase grande, pero no dice de qué trata la app:
                como H1 no le servía a Google ni a quien llega de una búsqueda. */}
            <h1 className="kicker home-hero__h1 reveal stagger-1">
              App gratis de notas, malla curricular y exámenes pasados para universitarios
            </h1>
            <p className="display home-hero__title reveal stagger-2">
              Tu carrera,<br />en <em>orden</em>.
            </p>
            <p className="home-hero__lead reveal stagger-3">
              ¿Cuánto necesitas en el final para aprobar? UniCali te lo dice antes de que rindas.
              Tus notas, tu malla curricular y los exámenes pasados de cada curso, en tu celular.
            </p>
            <div className="home-hero__ctas reveal stagger-4">
              <a href="https://play.google.com/store/apps/details?id=com.mantra.unsap" className="btn btn--primary" target="_blank" rel="noopener noreferrer">
                Instalar gratis
              </a>
              <a href="#early-access" className="btn btn--ghost">Acceso anticipado</a>
            </div>
            {/* Enlace visible desde la portada: Google arma los enlaces que muestra bajo
                «unicali» con los enlaces más destacados de esta página. */}
            <p className="home-hero__lead reveal stagger-4" style={{ marginTop: '1rem' }}>
              ¿Solo quieres sacar tu nota? Usa la{' '}
              <a href="/herramientas/calculadora-unsa">calculadora de notas UNSA</a> gratis en la web.
            </p>
            <ul className="home-hero__chips reveal stagger-4" aria-label="Universidades con UniCali">
              {HOME_UNIVERSITIES.map(u => (
                <li key={u.slug} className="chip chip--s chip--logo">
                  <img className="uni-logo uni-logo--xs" src={universityLogoPath(u.slug) ?? ''} alt="" width={18} height={18} loading="lazy" />
                  {u.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="home-hero__phone reveal stagger-2">
            <p className="kicker">Tus datos, en tu celular</p>
            <Suspense fallback={<div style={{ height: '500px', width: '240px' }} />}>
              <PrivacyPhone />
            </Suspense>
            <p className="kicker home-hero__hint">
              {isTouch ? 'Desliza para ver la app' : 'Mueve el cursor para ver la app'}
            </p>
          </div>
        </div>
      </section>

      {/* Módulos — bento */}
      <section id="features" className="section-standard">
        <div className="container">
          <header className="section-head reveal">
            <p className="kicker">Módulos</p>
            <h2>Todo lo que necesitas para tus cursos</h2>
            <p className="section-head__lead">No son funciones de vitrina: cada una existe porque a nosotros también nos pasó.</p>
          </header>

          <div className="bento">
            <article className="bento__hero card card--wine reveal">
              <p className="kicker bento__kicker">Lo más usado</p>
              <h3 className="display bento__title">¿Qué nota necesitas?</h3>
              <p>Escribe lo que llevas y descubre la nota exacta que necesitas en el sustitutorio o en el final para aprobar.</p>
              <div className="bento__stat" aria-hidden="true">
                <span className="display">10.5</span>
                <span className="kicker bento__kicker">nota aprobatoria UNSA</span>
              </div>
              <a href="/herramientas/calculadora-unsa" className="btn btn--ghost" style={{ marginTop: '1.25rem', alignSelf: 'flex-start' }}>
                Abrir la calculadora de notas UNSA
              </a>
            </article>
            <FeatureItem icon={<NotesIcon />} title="Tus notas"
              desc="Escribe tus notas y la app lleva tu promedio ponderado por ti, curso por curso." stagger="stagger-1" />
            <FeatureItem icon={<LibraryIcon />} title="Biblioteca"
              desc="Busca exámenes pasados y apuntes de tu curso y descárgalos para estudiar sin conexión." stagger="stagger-2" />
            <FeatureItem icon={<ReviewIcon />} title="Reseñas de docentes"
              desc="Lee qué cuentan otros estudiantes de cada docente antes de matricularte, sin mostrar tu nombre." stagger="stagger-1" />
            <FeatureItem icon={<ShieldIcon />} title="Tus datos en tu celular"
              desc="Tus notas se guardan en tu celular y se abren igual sin conexión, en el bus o en el salón." stagger="stagger-2" />
            <CampusSocialCard />
            <FeatureItem icon={<RecorderIcon />} title="Grabadora de clases"
              desc="Graba la clase completa y vuelve a escucharla cuando prepares tu examen." stagger="stagger-1" />
            <FeatureItem icon={<AIIcon />} title="Asistente con IA"
              desc="Pregunta dentro de la app cuando un tema no quede claro y sigue la conversación hasta entenderlo." stagger="stagger-2" beta />
            <FeatureItem icon={<ScheduleIcon />} title="Horarios"
              desc="Prueba secciones, compara docentes y comparte tu horario como imagen cuando quede bien." stagger="stagger-3" beta />
            <FeatureItem icon={<GroupCalIcon />} title="Trabajos en grupo"
              desc="Reparte las tareas del trabajo grupal y deja a la vista quién entrega qué." stagger="stagger-1" beta />
          </div>
        </div>
      </section>

      {/* Mallas — enlazado interno hacia /malla */}
      <section id="mallas" className="section-standard">
        <div className="container home-malla">
          <div className="reveal">
            <p className="kicker">Nuevo · gratis en la web</p>
            <h2>Tu malla curricular, interactiva</h2>
            <p className="section-head__lead">
              Toca un curso y mira qué necesitas aprobar antes y qué te desbloquea. Marca lo que ya
              llevaste y ve cuántos créditos te faltan, con los datos del plan de estudios oficial.
            </p>
            <div className="home-hero__ctas">
              <a href="/malla" className="btn btn--primary">Ver mallas por carrera</a>
              <a href="/malla/unsa" className="btn btn--ghost">Mallas de la UNSA</a>
            </div>
          </div>
          <div className="home-malla__preview card card--glass reveal stagger-2" aria-hidden="true">
            {[['Semestre I', ['Álgebra Lineal', 'Cálculo I']], ['Semestre II', ['Cálculo II', 'Física I']], ['Semestre III', ['Ecuaciones Dif.', 'Física II']]].map(([t, cs]) => (
              <div key={t as string} className="home-malla__col">
                <span className="kicker">{t as string}</span>
                {(cs as string[]).map((c, i) => (
                  <span key={c} className={`home-malla__course${i === 0 ? ' is-req' : ''}`}>{c}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Early Access Section */}
      <section id="early-access" className="section-standard" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="reveal" style={{ textAlign: 'center', marginBottom: '5rem' }}>
            <p className="kicker">Programa beta</p>
            <h2>Forma parte del equipo</h2>
            <p style={{ color: 'var(--text-dim)', maxWidth: '600px', margin: '1.5rem auto', fontWeight: 300 }}>
              Entra a lo que todavía no sale para todos y dinos qué se queda, qué se arregla y qué sobra.
            </p>
          </div>

          <div className="form-container reveal stagger-2">
            {formState.succeeded ? (
              <div className="success-message">
                <h3 style={{ marginBottom: '1.5rem' }}>Registro Completado</h3>
                <p style={{ color: 'var(--text-dim)', marginBottom: '2.5rem' }}>
                  Gracias por unirte. Ahora puedes acceder al canal de pruebas oficial.
                </p>
                <a href="https://play.google.com/apps/testing/com.mantra.unsap" className="btn-minimal" target="_blank" rel="noopener noreferrer">
                  Acceder a la Beta en Google Play
                </a>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit}>
                <div className="input-group">
                  <input type="text" name="name" id="name" className="input-minimal" placeholder=" " required />
                  <label htmlFor="name" className="input-label">Nombre Completo</label>
                </div>
                <div className="input-group">
                  <input type="email" name="email" id="email" className="input-minimal" placeholder=" " required />
                  <label htmlFor="email" className="input-label">Correo Institucional / Personal</label>
                </div>
                <div style={{ textAlign: 'center', marginTop: '4rem' }}>
                  <button type="submit" className="btn-minimal" disabled={formState.submitting} style={{ border: 'none', cursor: 'pointer' }}>
                    {formState.submitting ? 'Registrando...' : 'Solicitar Acceso'}
                  </button>
                  <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem', alignItems: 'center' }}>
                    <a href="https://play.google.com/apps/testing/com.mantra.unsap" className="secondary-link" target="_blank" rel="noopener noreferrer">
                      ¿Ya eres verificador? Acceso Directo
                    </a>
                    <WhatsAppLink />
                  </div>
                </div>
                {formState.errors && (
                  <p style={{ color: 'var(--primary)', fontSize: '0.8rem', marginTop: '1.5rem', textAlign: 'center' }}>
                    {formState.errors}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Instalar — tres pasos */}
      <section id="install" className="section-standard">
        <div className="container install">
          <div className="reveal">
            <p className="kicker">Empezar</p>
            <h2>Tres pasos para empezar</h2>
            <ol className="steps">
              <Step num="01" title="Instalar" text="Abre Google Play, busca UniCali e instala la app de forma segura." />
              <Step num="02" title="Registrarse" text="Crea tu cuenta con tu correo institucional." />
              <Step num="03" title="Explorar" text="Accede a tus notas, horarios, comunidad y todas las funciones académicas." />
            </ol>
          </div>
          <a href="https://play.google.com/store/apps/details?id=com.mantra.unsap" target="_blank" rel="noopener noreferrer"
             className="install__play card card--glass reveal stagger-2">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="var(--primary)" aria-hidden="true">
              <path d="M3 20.5v-17c0-.83 1-.83 1.5-.5l16 8.5-16 8.5c-.5.33-1.5.33-1.5-.5z" />
            </svg>
            <span className="display install__play-title">Google Play</span>
            <span className="kicker">Prueba abierta · gratis</span>
          </a>
        </div>
      </section>
    </>
  );
};

/* ── Icons ─────────────────────────────────────────────────── */
const Ico: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const NotesIcon: React.FC = () => <Ico><rect x="4" y="2" width="16" height="20" rx="1"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/></Ico>;
const ShieldIcon: React.FC = () => <Ico><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></Ico>;
const LibraryIcon: React.FC = () => <Ico><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/></Ico>;
const RecorderIcon: React.FC = () => <Ico><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/></Ico>;
const ReviewIcon: React.FC = () => <Ico><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></Ico>;
const CommunityIcon: React.FC = () => <Ico><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></Ico>;
const AIIcon: React.FC = () => <Ico><path d="M12 2L9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5z"/></Ico>;
const GroupCalIcon: React.FC = () => <Ico><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="12" y2="19"/></Ico>;
const ScheduleIcon: React.FC = () => <Ico><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="12" cy="15" r="3"/><line x1="12" y1="13" x2="12" y2="15"/><line x1="12" y1="15" x2="13.5" y2="15"/></Ico>;

/* ── Feature Card ───────────────────────────────────────────── */
const FeatureItem: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
  stagger: string;
  beta?: boolean;
}> = ({ icon, title, desc, stagger, beta = false }) => (
  <article className={`feature minimal-card reveal ${stagger}`}>
    {beta && <span className="pill feature__beta">Beta</span>}
    <div className="feature__icon">{icon}</div>
    <h3 className="feature__title">{title}</h3>
    <p className="feature__desc">{desc}</p>
  </article>
);

/* ── Campus Social — tarjeta ancha ─────────────────────────── */
const CampusSocialCard: React.FC = () => (
  <article className="bento__wide minimal-card reveal">
    <div className="feature__icon"><CommunityIcon /></div>
    <h3 className="display bento__wide-title">Campus Social</h3>
    <p className="feature__desc">
      Publica una duda y que te responda alguien que ya llevó el curso. Busca compañeros en el
      directorio y comparte el material que a ti te salvó.
    </p>
    <ul className="bento__tags" aria-label="Temas">
      {['Docentes', 'Cursos', 'Parciales', 'Apuntes', 'Exámenes'].map(t => <li key={t} className="chip chip--s">{t}</li>)}
    </ul>
  </article>
);

const Step: React.FC<{ num: string; title: string; text: string }> = ({ num, title, text }) => (
  <li className="step">
    <span className="step__num mono">{num}</span>
    <div>
      <h3 className="step__title">{title}</h3>
      <p className="step__text">{text}</p>
    </div>
  </li>
);

/* ── WhatsApp Link ─────────────────────────────────────────── */
const WhatsAppLink: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [hovered, setHovered] = useState(false);
  const url = "https://whatsapp.com/channel/0029Vb8gjmI4inohiYR8iI33";

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  return (
    <div 
      style={{ textAlign: 'center', position: 'relative' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.4rem',
        position: 'relative'
      }}>
        <a 
          href={url}
          target="_blank" 
          rel="noopener noreferrer"
          style={{
            fontSize: '0.8rem',
            color: 'var(--text-dim)',
            textDecoration: 'none',
            opacity: 0.7,
            transition: 'color 0.2s, opacity 0.2s',
            cursor: 'pointer',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = 'var(--primary)';
            e.currentTarget.style.opacity = '1';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = 'var(--text-dim)';
            e.currentTarget.style.opacity = '0.7';
          }}
        >
          <span style={{ transition: 'opacity 0.2s', opacity: copied ? 0 : 1 }}>
            O únete a nuestro <span style={{ textDecoration: 'underline' }}>Canal de WhatsApp</span>
          </span>
        </a>
        
        {!isTouch && (
          <button 
            onClick={handleCopy}
            title="Copiar enlace"
            style={{ 
              background: 'transparent',
              border: 'none',
              padding: '0.2rem',
              cursor: 'pointer',
              color: 'var(--text-dim)',
              opacity: (hovered && !copied) ? 0.8 : 0, 
              transition: 'opacity 0.2s, color 0.2s',
              display: 'flex',
              alignItems: 'center'
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--primary)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-dim)'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
            </svg>
          </button>
        )}
      </div>

      {copied && (
        <span style={{ 
          position: 'absolute', 
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'var(--primary)',
          fontWeight: 400,
          fontSize: '0.8rem',
          pointerEvents: 'none',
          whiteSpace: 'nowrap'
        }}>
          ¡Copiado!
        </span>
      )}
    </div>
  );
};

export default Home;

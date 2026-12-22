/* que mira bobo, anda palla. Usa la app mejor. */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import type { GradeUnit } from '../../domain/GradeUnit';
import { GradeCalculatorUseCase } from '../../usecases/GradeCalculatorUseCase';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import programIndex from '../../data/programs.json';

const INSTALL_DISMISSED_KEY = 'calc-unsa-install-dismissed';

/* ── Structured Data — module level (no re-crea en re-renders) ─── */
const SCHEMA_APP = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Calculadora de Notas UNSA',
  alternateName: 'Calculadora UNSA UniCali',
  url: 'https://www.unicali.app/herramientas/calculadora-unsa',
  applicationCategory: 'EducationalApplication',
  applicationSubCategory: 'Calculator',
  operatingSystem: 'Web',
  browserRequirements: 'Requiere JavaScript',
  inLanguage: 'es-PE',
  description: 'Calcula el promedio final de un curso de la Universidad Nacional de San Agustín (UNSA) con la evaluación continua y el examen de cada unidad, y la nota que te falta para aprobar.',
  featureList: [
    'Promedio final del curso con las tres unidades',
    'Pesos de evaluación continua y examen editables según tu sílabo',
    'Nota exacta y nota redondeada',
    'Nota que necesitas en lo que falta para llegar a 10.5',
    'Guarda tus notas en el dispositivo para cuando vuelvas',
    'Funciona sin internet después de la primera visita',
    'Gratis y sin registro',
  ],
  audience: {
    '@type': 'Audience',
    audienceType: 'Estudiantes universitarios de la UNSA — Arequipa, Perú',
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'PEN',
    availability: 'https://schema.org/InStock',
  },
  author: { '@type': 'Organization', name: 'UniCali', url: 'https://www.unicali.app' },
  provider: { '@type': 'Organization', name: 'UniCali', url: 'https://www.unicali.app' },
});

const SCHEMA_BREADCRUMB = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'UniCali', item: 'https://www.unicali.app' },
    { '@type': 'ListItem', position: 2, name: 'Calculadora de notas UNSA', item: 'https://www.unicali.app/herramientas/calculadora-unsa' },
  ],
});

/* Preguntas visibles en la página y en el JSON-LD (mismo texto en ambos). */
const SAVED_UNITS_KEY = 'unicali.calculadora-unsa.notas.v1';

const DEFAULT_UNITS: GradeUnit[] = [
  { id: 0, name: 'Unidad 1', continua: '', parcial: '', wContinua: 20, wParcial: 13 },
  { id: 1, name: 'Unidad 2', continua: '', parcial: '', wContinua: 20, wParcial: 13 },
  { id: 2, name: 'Unidad 3', continua: '', parcial: '', wContinua: 20, wParcial: 14 },
];

/** Solo campos numéricos válidos (0-100) o vacíos: lo guardado puede venir de otra versión. */
function pickUnit(raw: unknown): Partial<GradeUnit> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Partial<GradeUnit> = {};
  for (const key of ['continua', 'parcial', 'wContinua', 'wParcial'] as const) {
    const v = (raw as Record<string, unknown>)[key];
    const isWeight = key === 'wContinua' || key === 'wParcial';
    if ((v === '' && !isWeight) || (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100)) {
      (out as Record<string, unknown>)[key] = v;
    }
  }
  return out;
}

const FAQ = [
  {
    question: '¿Cómo se calcula el promedio final de un curso en la UNSA?',
    answer:
      'Cada nota se multiplica por su peso y se suman los resultados. El curso tiene tres unidades y en cada una hay una nota de evaluación continua y una de examen. Los pesos vienen en el sílabo y entre todos suman 100 %.',
  },
  {
    question: '¿Con cuánto se aprueba un curso en la UNSA?',
    answer:
      'La nota aprobatoria es 11 en la escala de 0 a 20. Un promedio de 10.5 se redondea a 11, por eso la calculadora marca 10.5 como el mínimo para aprobar.',
  },
  {
    question: '¿Qué pongo si mi curso usa otros porcentajes?',
    answer:
      'Toca el porcentaje que aparece junto a cada evaluación y escribe el de tu sílabo. Revisa que los seis porcentajes sumen 100.',
  },
  {
    question: '¿Cuánto me falta para aprobar?',
    answer:
      'Llena las notas que ya tienes y deja vacías las que faltan. La calculadora te dice qué nota necesitas en cada evaluación pendiente para llegar a 10.5.',
  },
  {
    question: '¿En qué se diferencia del promedio ponderado del semestre?',
    answer:
      'Esta calculadora saca la nota final de un curso. El promedio ponderado junta todos tus cursos del semestre y usa los créditos de cada uno como peso. Para eso está la calculadora de promedio ponderado UNSA.',
  },
  {
    question: '¿Se guardan mis notas?',
    answer:
      'Sí. Las notas y los porcentajes se guardan en tu navegador, en este dispositivo, así que al volver los encuentras como los dejaste. No se envían a ningún servidor. El botón Borrar notas los limpia.',
  },
  {
    question: '¿Dónde veo mis notas oficiales de la UNSA?',
    answer:
      'En la Consulta de Notas Parciales de la UNSA (extranet.unsa.edu.pe), con tu usuario de estudiante. La calculadora solo hace la cuenta; la nota que vale es la que registra tu docente.',
  },
];

/* Ejemplo de la tabla de la fórmula: mismos porcentajes que la calculadora y las
   mismas notas que el párrafo de abajo (14 y 12, 15 y 10, 13 y 11 → 12.8). */
const FORMULA_EXAMPLE = [
  { label: 'Unidad 1, continua', weight: 20, grade: 14 },
  { label: 'Unidad 1, examen', weight: 13, grade: 12 },
  { label: 'Unidad 2, continua', weight: 20, grade: 15 },
  { label: 'Unidad 2, examen', weight: 13, grade: 10 },
  { label: 'Unidad 3, continua', weight: 20, grade: 13 },
  { label: 'Unidad 3, examen final', weight: 14, grade: 11 },
];
const FORMULA_EXAMPLE_TOTAL = FORMULA_EXAMPLE.reduce((sum, row) => sum + (row.weight * row.grade) / 100, 0);

const SCHEMA_FAQ = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
});

const SHARE_URL = 'https://www.unicali.app/herramientas/calculadora-unsa';
const SHARE_WHATSAPP_URL = `https://wa.me/?text=${encodeURIComponent(
  `Calculadora de notas UNSA: pones tu continua y tus exámenes y te dice tu promedio y cuánto te falta para aprobar ${SHARE_URL}`,
)}`;

const GradeCalculator: React.FC = () => {
  const [expandedUnit, setExpandedUnit] = useState<number | null>(0);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasCelebrated = useRef(false);
  const { canInstall, promptInstall } = useInstallPrompt();
  const [installDismissed, setInstallDismissed] = useState(
    () => localStorage.getItem(INSTALL_DISMISSED_KEY) === '1'
  );

  const dismissInstall = () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    setInstallDismissed(true);
  };

  // Las notas se guardan en el navegador: el estudiante vuelve a lo largo del
  // semestre a completar la unidad siguiente y no tiene que escribirlo todo otra vez.
  // React monta con createRoot (sin hidratación), así que leer localStorage aquí es seguro.
  const [units, setUnits] = useState<GradeUnit[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_UNITS_KEY) ?? 'null');
      if (Array.isArray(saved) && saved.length === DEFAULT_UNITS.length) {
        return DEFAULT_UNITS.map((u, i) => ({ ...u, ...pickUnit(saved[i]) }));
      }
    } catch {}
    return DEFAULT_UNITS;
  });
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_UNITS_KEY, JSON.stringify(units));
    } catch {}
  }, [units]);
  const clearGrades = () =>
    setUnits(prev => prev.map(u => ({ ...u, continua: '', parcial: '' })));

  // La web app tiene su propia navegación fija (AppShell): en móvil la barra de pestañas
  // abajo (.tabbar) y en escritorio la barra lateral a la izquierda (.sidebar).
  // La barra del resultado se sube el alto de las pestañas y empieza donde acaba la
  // barra lateral, para que el promedio nunca quede tapado.
  const [tabbarHeight, setTabbarHeight] = useState(0);
  const [sidebarWidth, setSidebarWidth] = useState(0);
  useEffect(() => {
    const tabbar = document.querySelector<HTMLElement>('.tabbar');
    const sidebar = document.querySelector<HTMLElement>('.sidebar');
    if (!tabbar && !sidebar) return;
    const visible = (el: HTMLElement | null) => !!el && getComputedStyle(el).display !== 'none';
    const measure = () => {
      setTabbarHeight(visible(tabbar) ? tabbar!.offsetHeight : 0);
      setSidebarWidth(visible(sidebar) ? sidebar!.offsetWidth : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (tabbar) observer.observe(tabbar);
    if (sidebar) observer.observe(sidebar);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Al escribir una nota, el navegador desplaza la casilla para mostrarla. Con este margen
  // la deja por encima de la barra del promedio y de las pestañas, no detrás de ellas.
  const resultBarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = resultBarRef.current;
    if (!bar) return;
    const root = document.documentElement;
    const apply = () => {
      root.style.scrollPaddingBottom = `${bar.offsetHeight + tabbarHeight + 16}px`;
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.scrollPaddingBottom = '';
    };
  }, [tabbarHeight]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const finalGrade = useMemo(() => {
    // esta logica de los pesos le tocaba a Juan pero se fue a tomar mate, asi que lo hice yo
    return GradeCalculatorUseCase.calculateFinalGrade(units);
  }, [units]);
  const roundedGrade = GradeCalculatorUseCase.roundedGrade(finalGrade);
  const outlook = useMemo(() => GradeCalculatorUseCase.passOutlook(units), [units]);
  const weightTotal = units.reduce((acc, u) => acc + Number(u.wContinua || 0) + Number(u.wParcial || 0), 0);
  const outlookText =
    outlook.status === 'passed' ? 'Con estas notas ya apruebas el curso.'
    : outlook.status === 'needed' ? `Necesitas ${outlook.grade} o más en cada evaluación que te falta para aprobar.`
    : outlook.status === 'impossible' ? 'Con estas notas no llegas a 10.5. Revisa si tu curso tiene examen sustitutorio.'
    : 'Llena las notas que ya tienes y te decimos cuánto te falta para aprobar.';

  const launchConfetti = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Array<{ x: number; y: number; size: number; color: string; speed: number; angle: number }> = [];
    const palette = getComputedStyle(document.documentElement);
    const colors = ['--action', '--gold', '--sage', '--primary'].map((token) =>
      palette.getPropertyValue(token).trim()
    );

    for (let i = 0; i < 100; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: Math.random() * 3 + 2,
        angle: Math.random() * 6.28
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.y += p.speed;
        p.x += Math.sin(p.angle) * 2;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });

      if (particles.some(p => p.y < canvas.height)) {
        requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    render();
  };

  // Lógica de celebración (Confeti de alto rendimiento)
  useEffect(() => {
    if (finalGrade >= 11 && !hasCelebrated.current) {
      launchConfetti();
      hasCelebrated.current = true;
    } else if (finalGrade < 11) {
      hasCelebrated.current = false;
    }
  }, [finalGrade]);

  const handleUpdate = (id: number, field: keyof GradeUnit, value: string) => {
    const num = value === '' ? '' : Math.round(Number(value));
    setUnits(prev => prev.map(u => u.id === id ? { ...u, [field]: num } : u));
  };

  return (
    <>
      <Helmet>
        {/* ── Primary SEO ─────────────────────────────── */}
        <title>Calculadora de notas UNSA: calcula tu promedio y cuánto te falta</title>
        <meta name="description"
              content="La calculadora de notas UNSA saca tu promedio final con la continua y los parciales de tus tres unidades, y te dice cuánto te falta para aprobar. Tus notas se guardan." />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.unicali.app/herramientas/calculadora-unsa" />

        {/* ── Open Graph ──────────────────────────────── */}
        <meta property="og:title" content="Calculadora de notas UNSA: calcula tu promedio y cuánto te falta" />
        <meta property="og:description" content="¿Cuánto necesitas en el examen que te falta? Pon tus notas y mira tu promedio final del curso en la UNSA." />
        <meta property="og:url" content="https://www.unicali.app/herramientas/calculadora-unsa" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:image" content="https://www.unicali.app/og-image.png" />
        <meta property="og:locale" content="es_PE" />

        {/* ── Twitter / X Card ────────────────────────── */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Calculadora de notas UNSA: calcula tu promedio y cuánto te falta" />
        <meta name="twitter:description" content="Pon tus notas y mira tu promedio final del curso y lo que te falta para aprobar." />
        <meta name="twitter:image" content="https://www.unicali.app/og-image.png" />

        {/* ── Structured Data ─────────────────────────── */}
        <script type="application/ld+json">{SCHEMA_APP}</script>
        <script type="application/ld+json">{SCHEMA_BREADCRUMB}</script>
        <script type="application/ld+json">{SCHEMA_FAQ}</script>
      </Helmet>

      {/* Canvas para la celebración */}
      <canvas 
        ref={canvasRef} 
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2000 }}
      />

      <section className="section-hero" style={{ paddingTop: isMobile ? '1.25rem' : undefined, paddingBottom: '15rem' }}>
        <div className="container" style={{ maxWidth: '1200px' }}>
          <span className="section-label">UNSA Arequipa</span>
          
          <div className="reveal" style={{ marginBottom: isMobile ? '1.5rem' : '4rem' }}>
            {!isMobile && <span className="meta-label">Promedio final del curso</span>}
            <h1 style={{ marginTop: isMobile ? '0.5rem' : '1.5rem', fontSize: isMobile ? '2.2rem' : 'clamp(2.5rem, 10vw, 5rem)', fontStyle: 'italic' }}>Calculadora de notas UNSA</h1>
            <p style={{ color: 'var(--text-dim)', fontWeight: 300, marginTop: isMobile ? '0.75rem' : '1.5rem', maxWidth: '650px', lineHeight: 1.6, fontSize: isMobile ? '0.95rem' : undefined }}>
              La calculadora de notas UNSA saca tu promedio final del curso. Escribe tu evaluación
              continua y tus exámenes de cada unidad y te dice cuánto te falta para 10.5. Tus notas se
              quedan guardadas en este dispositivo para cuando vuelvas.
            </p>

            {canInstall && !installDismissed && (
              <div style={{
                marginTop: '2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
                padding: '1rem 1.5rem',
                border: '1px solid var(--border)',
                background: 'var(--bg-subtle)',
                maxWidth: '650px',
              }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', margin: 0 }}>
                  Agrega la calculadora a tu pantalla de inicio y úsala sin conexión, cada ciclo.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexShrink: 0 }}>
                  <button onClick={promptInstall} className="btn-minimal" style={{ fontSize: '0.65rem', padding: '0.6rem 1.2rem' }}>
                    Instalar
                  </button>
                  <button
                    onClick={dismissInstall}
                    aria-label="Cerrar"
                    style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }}
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="reveal stagger-1">
            <div className={isMobile ? "accordion-container" : "luxury-grid"}>
              {units.map((unit) => (
                <UnitCard 
                  key={unit.id}
                  unit={unit}
                  isMobile={isMobile}
                  isOpen={!isMobile || expandedUnit === unit.id}
                  onToggle={() => setExpandedUnit(expandedUnit === unit.id ? null : unit.id)}
                  onChange={(f, v) => handleUpdate(unit.id, f, v)}
                />
              ))}
            </div>
          </div>

          <div className="reveal" role="status" aria-live="polite" style={{ marginTop: '3rem', maxWidth: '650px' }}>
            <p style={{ fontSize: '1.05rem', color: 'var(--text)', margin: 0 }}>{outlookText}</p>
            {weightTotal !== 100 && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '0.75rem' }}>
                Tus porcentajes suman {weightTotal} %. Deben sumar 100 % como en tu sílabo.
              </p>
            )}
          </div>

          <div className="reveal" style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <a
              href={SHARE_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-minimal"
              style={{ fontSize: '0.75rem', padding: '0.7rem 1.4rem', width: 'auto' }}
            >
              Compartir por WhatsApp
            </a>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
              Pásala al grupo de tu salón.
            </span>
            <button
              type="button"
              onClick={clearGrades}
              className="btn-minimal"
              style={{ fontSize: '0.75rem', padding: '0.7rem 1.4rem', width: 'auto' }}
            >
              Borrar notas
            </button>
          </div>

          <section id="como-se-calcula" className="reveal" style={{ marginTop: '8rem', maxWidth: '760px', color: 'var(--text-dim)', fontWeight: 300, lineHeight: 1.8 }}>
            <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1rem' }}>
              Cómo se calcula tu promedio final en la UNSA
            </h2>
            <p style={{ color: 'var(--text)' }}>
              Promedio final = Σ (nota × porcentaje). Apruebas con 10.5 o más, que se redondea a 11.
            </p>
            <table style={{ width: '100%', margin: '1.5rem 0', borderCollapse: 'collapse' }}>
              <caption style={{ textAlign: 'left', marginBottom: '0.75rem' }}>
                Ejemplo con los porcentajes que trae la calculadora
              </caption>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th scope="col">Evaluación</th>
                  <th scope="col">Porcentaje</th>
                  <th scope="col">Nota</th>
                  <th scope="col">Aporte</th>
                </tr>
              </thead>
              <tbody>
                {FORMULA_EXAMPLE.map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td>{row.label}</td>
                    <td>{row.weight} %</td>
                    <td>{row.grade}</td>
                    <td>{((row.weight * row.grade) / 100).toFixed(2)}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" style={{ textAlign: 'left' }}>Promedio final</th>
                  <td>100 %</td>
                  <td />
                  <td>{FORMULA_EXAMPLE_TOTAL.toFixed(1)}</td>
                </tr>
              </tbody>
            </table>
            <p>
              En la UNSA cada curso se divide en tres unidades. En cada unidad tienes una nota de
              evaluación continua (prácticas, trabajos, exposiciones) y una nota de examen. Cada nota
              pesa lo que dice el sílabo del curso.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Para sacar el promedio multiplicas cada nota por su porcentaje y sumas todo. Con los
              porcentajes que trae la calculadora (20 % y 13 % en las dos primeras unidades, 20 % y
              14 % en la tercera), un estudiante con 14 y 12 en la primera unidad, 15 y 10 en la
              segunda y 13 y 11 en la tercera tiene 12.8. Redondeado, su nota final es 13.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Apruebas con 11. Un promedio de 10.5 o más se redondea a 11.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Qué se redondea y cuándo quedas en abandono lo explica la{' '}
              <Link to="/guias/nota-aprobatoria-unsa">guía de la nota aprobatoria UNSA</Link>. Si no te
              alcanza, mira qué nota reemplaza el{' '}
              <Link to="/guias/examen-sustitutorio-unsa">examen sustitutorio</Link>.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Tus notas oficiales las publica la UNSA en la{' '}
              <a href="http://extranet.unsa.edu.pe/sisacad/parciales18/" target="_blank" rel="noopener">
                Consulta de Notas Parciales
              </a>
              , con tu usuario de estudiante. Cópialas aquí para saber cuánto te falta.
            </p>
          </section>

          <section className="reveal" style={{ marginTop: '6rem', maxWidth: '760px' }}>
            <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>
              Preguntas frecuentes
            </h2>
            {FAQ.map((item) => (
              <div key={item.question} style={{ borderTop: '1px solid var(--border)', padding: '1.25rem 0' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 500, marginBottom: '0.5rem' }}>{item.question}</h3>
                <p style={{ color: 'var(--text-dim)', fontWeight: 300, lineHeight: 1.7, margin: 0 }}>{item.answer}</p>
              </div>
            ))}
          </section>

          {/*
              PUERTA DE ENTRADA AL CLUSTER PROGRAMATICO:
              Es el unico enlace desde el sitio existente hacia /calculadora/*.
              Sin el, esas paginas solo serian alcanzables por el sitemap, y las
              paginas huerfanas rara vez llegan a indexarse. El indice lo genera
              scripts/seo/generate-pages.mjs desde las paginas publicadas.
          */}
          <nav className="reveal" aria-label="Calculadoras por escuela profesional" style={{ marginTop: '8rem' }}>
            <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1rem' }}>
              ¿Buscas tu promedio ponderado del semestre?
            </h2>
            <p style={{ color: 'var(--text-dim)', fontWeight: 300, marginBottom: '2rem', maxWidth: '60ch' }}>
              El promedio ponderado junta todos tus cursos y usa sus créditos como peso. Elige tu
              escuela y usa la <Link to="/calculadora">calculadora de promedio ponderado UNSA</Link>,
              con los cursos y créditos de tu plan ya cargados.
            </p>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: '0.6rem',
              }}
            >
              {programIndex.programs.map((program) => (
                <li key={program.path} style={{ fontSize: '0.88rem' }}>
                  <Link to={program.path}>{program.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {/* 
          STICKY-RESULT-INTERFACE:
          Se eliminó la clase 'reveal' para garantizar visibilidad inmediata.
          Optimizado con padding para áreas seguras en móviles (iOS/Android).
      */}
      <div ref={resultBarRef} style={{
        position: 'fixed',
        bottom: tabbarHeight,
        left: sidebarWidth,
        right: 0,
        background: 'var(--glass)',
        backdropFilter: 'blur(25px)',
        borderTop: '1px solid var(--border)',
        padding: tabbarHeight ? '0.5rem 0' : '1rem 0 calc(1rem + env(safe-area-inset-bottom))',
        zIndex: 1000,
        boxShadow: '0 -10px 40px rgba(0,0,0,0.1)'
      }}>
        <div className="container" style={{ maxWidth: '1200px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ flexShrink: 0 }}>
            <span className="meta-label" style={{ fontSize: isMobile ? '0.55rem' : '0.6rem' }}>Promedio final · Redondeado {roundedGrade}</span>
            <div style={{ 
              fontSize: isMobile ? '2rem' : 'clamp(2.5rem, 10vw, 4rem)', 
              fontFamily: 'var(--font-serif)', 
              color: finalGrade >= 10.5 ? 'var(--primary)' : 'var(--text)',
              lineHeight: 1,
              marginTop: '0.2rem',
              transition: 'color 0.5s ease'
            }}>
              {finalGrade.toFixed(2)}
            </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
            <p style={{ fontSize: '0.65rem', color: 'var(--text-dim)', lineHeight: '1.2', display: isMobile ? 'none' : 'block' }}>
              {finalGrade >= 11 ? 'Excelente desempeño!' : '¿Cansado de calcular a mano?'}
            </p>
            <Link to="/descargar" className="btn-minimal" style={{ 
              padding: isMobile ? '0.5rem 1rem' : '0.8rem 1.8rem', 
              fontSize: '0.65rem',
              whiteSpace: 'nowrap'
            }}>
              {isMobile ? 'App' : 'Descargar UniCali'}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

const UnitCard: React.FC<{
  unit: GradeUnit;
  isMobile: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (field: keyof GradeUnit, value: string) => void;
}> = ({ unit, isMobile, isOpen, onToggle, onChange }) => {
  // todo: arreglar la animacion en safari cuando haya tiempo (nunca)
  
  const colors = {
    continua: 'var(--gold)',
    parcial: 'var(--primary)'
  };

  return (
    <div className={`col-span-4`} style={{ 
      border: isMobile ? 'none' : '1px solid var(--border)',
      borderBottom: isMobile ? '1px solid var(--border)' : '1px solid var(--border)',
      background: isOpen && isMobile ? 'var(--bg-subtle)' : 'transparent',
      overflow: 'hidden',
      transition: 'background 0.4s var(--ease-out)'
    }}>
      <div 
        onClick={isMobile ? onToggle : undefined}
        style={{ 
          padding: isMobile ? '1.5rem' : '2.5rem 2rem 2rem',
          cursor: isMobile ? 'pointer' : 'default',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <h3 style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.15em', fontWeight: 500 }}>{unit.name}</h3>
        {isMobile && !isOpen && (
          <span style={{ fontSize: '0.65rem', color: 'var(--primary)', letterSpacing: '0.05em' }}>
            C: {unit.continua || 0} | E: {unit.parcial || 0}
          </span>
        )}
      </div>

      <div style={{
        maxHeight: isOpen ? '600px' : '0',
        opacity: isOpen ? 1 : 0,
        transition: 'all 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        padding: isMobile ? (isOpen ? '0 1.5rem 2.5rem' : '0 1.5rem') : '0 2rem 2.5rem'
      }}>
        {/* Input Continua - Usando Dorado */}
        <div style={{ marginBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
            <span className="meta-label" style={{ opacity: 1, color: colors.continua }}>Evaluación continua</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <input 
                type="number" 
                value={unit.wContinua}
                onChange={(e) => onChange('wContinua', e.target.value)}
                style={{ width: '30px', background: 'none', border: 'none', color: colors.continua, fontSize: '0.75rem', textAlign: 'right', outline: 'none' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>%</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <input 
              type="number" 
              className="input-minimal"
              style={{ width: '60px', fontSize: '1.5rem', textAlign: 'center', padding: '0.5rem 0', borderColor: colors.continua }}
              value={unit.continua}
              onChange={(e) => onChange('continua', e.target.value)}
              min="0" max="20" step="1" placeholder="0"
            />
            <input 
              type="range" 
              min="0" max="20" step="1"
              style={{ accentColor: colors.continua }}
              value={unit.continua || 0}
              onChange={(e) => onChange('continua', e.target.value)}
            />
          </div>
        </div>

        {/* Input Parcial - Usando Guinda */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
            <span className="meta-label" style={{ opacity: 1, color: colors.parcial }}>{unit.id === 2 ? 'Examen final' : 'Examen parcial'}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <input 
                type="number" 
                value={unit.wParcial}
                onChange={(e) => onChange('wParcial', e.target.value)}
                style={{ width: '30px', background: 'none', border: 'none', color: colors.parcial, fontSize: '0.75rem', textAlign: 'right', outline: 'none' }}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>%</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <input 
              type="number" 
              className="input-minimal"
              style={{ width: '60px', fontSize: '1.5rem', textAlign: 'center', padding: '0.5rem 0', borderColor: colors.parcial }}
              value={unit.parcial}
              onChange={(e) => onChange('parcial', e.target.value)}
              min="0" max="20" step="1" placeholder="0"
            />
            <input 
              type="range" 
              min="0" max="20" step="1"
              style={{ accentColor: colors.parcial }}
              value={unit.parcial || 0}
              onChange={(e) => onChange('parcial', e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GradeCalculator;

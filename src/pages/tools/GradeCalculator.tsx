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
  description: 'Calcula el promedio ponderado de la Universidad Nacional de San Agustín (UNSA) con evaluación continua y examen parcial por unidad. Resultado exacto en tiempo real.',
  featureList: [
    'Cálculo de promedio ponderado por unidad académica',
    'Evaluación continua y examen parcial configurables',
    'Resultado en tiempo real sin recargar la página',
    'Compatible con el sistema de calificación de la UNSA (aprobado: 10.5)',
    'Gratuito y sin registro requerido',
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
    { '@type': 'ListItem', position: 2, name: 'Herramientas', item: 'https://www.unicali.app/herramientas' },
    { '@type': 'ListItem', position: 3, name: 'Calculadora de Notas UNSA', item: 'https://www.unicali.app/herramientas/calculadora-unsa' },
  ],
});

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

  const [units, setUnits] = useState<GradeUnit[]>([
    { id: 0, name: 'Unidad 1', continua: '', parcial: '', wContinua: 20, wParcial: 13 },
    { id: 1, name: 'Unidad 2', continua: '', parcial: '', wContinua: 20, wParcial: 13 },
    { id: 2, name: 'Unidad 3', continua: '', parcial: '', wContinua: 20, wParcial: 14 },
  ]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const finalGrade = useMemo(() => {
    // esta logica de los pesos le tocaba a Juan pero se fue a tomar mate, asi que lo hice yo
    return GradeCalculatorUseCase.calculateFinalGrade(units);
  }, [units]);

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
        <title>Calculadora de notas UNSA Arequipa | Promedio ponderado gratis</title>
        <meta name="description"
              content="Calcula tu promedio ponderado de la UNSA Arequipa con evaluación continua y parcial por unidad, y mira qué nota te falta para aprobar. Gratis y sin registro." />
        <meta name="keywords"
              content="calculadora de notas UNSA, calculadora UNSA, promedio ponderado UNSA, calcular promedio UNSA, herramientas UNSA, calculadora unicali, notas UNSA 2026, calculadora notas universitarias arequipa, calcular nota UNSA" />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://www.unicali.app/herramientas/calculadora-unsa" />

        {/* ── Open Graph ──────────────────────────────── */}
        <meta property="og:title" content="Calculadora de notas UNSA Arequipa | Promedio ponderado gratis" />
        <meta property="og:description" content="¿Cuánto necesitas para aprobar en la UNSA? Calcula tu promedio ponderado en tiempo real. Gratis y sin registro." />
        <meta property="og:url" content="https://www.unicali.app/herramientas/calculadora-unsa" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:image" content="https://www.unicali.app/og-image.png" />
        <meta property="og:locale" content="es_PE" />

        {/* ── Twitter / X Card ────────────────────────── */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Calculadora de notas UNSA Arequipa | Promedio ponderado gratis" />
        <meta name="twitter:description" content="Calcula tu promedio ponderado UNSA al instante. Gratis y sin registro." />
        <meta name="twitter:image" content="https://www.unicali.app/og-image.png" />

        {/* ── Structured Data ─────────────────────────── */}
        <script type="application/ld+json">{SCHEMA_APP}</script>
        <script type="application/ld+json">{SCHEMA_BREADCRUMB}</script>
      </Helmet>

      {/* Canvas para la celebración */}
      <canvas 
        ref={canvasRef} 
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2000 }}
      />

      <section className="section-hero" style={{ paddingBottom: '15rem' }}>
        <div className="container" style={{ maxWidth: '1200px' }}>
          <span className="section-label">Matemática Académica</span>
          
          <div className="reveal" style={{ marginBottom: '4rem' }}>
            <span className="meta-label">Playground Digital</span>
            <h1 style={{ marginTop: '1.5rem', fontSize: 'clamp(2.5rem, 10vw, 5rem)', fontStyle: 'italic' }}>Calculadora de Notas UNSA</h1>
            <p style={{ color: 'var(--text-dim)', fontWeight: 300, marginTop: '1.5rem', maxWidth: '650px', lineHeight: 1.6 }}>
              Utiliza nuestra calculadora para obtener tu promedio ponderado final de forma instantánea.
              Ideal para estudiantes de la Universidad Nacional de San Agustín que buscan precisión y rapidez sin configuraciones complejas.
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

          {/*
              PUERTA DE ENTRADA AL CLUSTER PROGRAMATICO:
              Es el unico enlace desde el sitio existente hacia /calculadora/*.
              Sin el, esas paginas solo serian alcanzables por el sitemap, y las
              paginas huerfanas rara vez llegan a indexarse. El indice lo genera
              scripts/seo/generate-pages.mjs desde las paginas publicadas.
          */}
          <nav className="reveal" aria-label="Calculadoras por escuela profesional" style={{ marginTop: '8rem' }}>
            <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1rem' }}>
              Calculadora por escuela profesional
            </h2>
            <p style={{ color: 'var(--text-dim)', fontWeight: 300, marginBottom: '2rem', maxWidth: '60ch' }}>
              Cada escuela tiene su propia calculadora de promedio ponderado, con las asignaturas y
              los créditos oficiales de su plan de estudios ya cargados.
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
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        width: '100%',
        background: 'var(--glass)',
        backdropFilter: 'blur(25px)',
        borderTop: '1px solid var(--border)',
        padding: '1rem 0 calc(1rem + env(safe-area-inset-bottom))',
        zIndex: 1000,
        boxShadow: '0 -10px 40px rgba(0,0,0,0.1)'
      }}>
        <div className="container" style={{ maxWidth: '1200px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ flexShrink: 0 }}>
            <span className="meta-label" style={{ fontSize: '0.6rem' }}>Promedio Final</span>
            <div style={{ 
              fontSize: 'clamp(2.5rem, 10vw, 4rem)', 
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
              padding: isMobile ? '0.7rem 1.2rem' : '0.8rem 1.8rem', 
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
            C: {unit.continua || 0} | P: {unit.parcial || 0}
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
            <span className="meta-label" style={{ opacity: 1, color: colors.continua }}>Evaluación Continua</span>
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
            <span className="meta-label" style={{ opacity: 1, color: colors.parcial }}>Examen Parcial</span>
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

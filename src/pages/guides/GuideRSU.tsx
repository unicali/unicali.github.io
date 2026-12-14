import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const GuideRSU: React.FC = () => {
  const schemaMarkup = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": "¿Qué es la RSU en la UNSA?",
    "description": "Si tienes que cumplir con la RSU, aquí ves qué es la Responsabilidad Social Universitaria en la UNSA y cómo planificar tu proyecto.",
    "author": {
      "@type": "Organization",
      "name": "UniCali",
      "url": "https://www.unicali.app/"
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": "https://www.unicali.app/guias/que-es-rsu-unsa"
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "¿Es obligatorio realizar proyectos de RSU?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Sí, según la Ley Universitaria 30220, la Responsabilidad Social Universitaria es una función ética y obligatoria para la obtención de grados académicos."
        }
      },
      {
        "@type": "Question",
        "name": "¿Cuándo se deben presentar los informes de RSU?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Generalmente se presentan al finalizar cada semestre académico, pero la planificación debe realizarse desde las primeras semanas."
        }
      }
    ]
  };

  return (
    <>
      <Helmet>
        <title>¿Qué es la RSU en la UNSA Arequipa? | Guía UniCali</title>
        <meta name="description" content="Si tienes que cumplir con la RSU, aquí ves qué es la Responsabilidad Social Universitaria en la UNSA y cómo planificar tu proyecto." />
        <link rel="canonical" href="https://www.unicali.app/guias/que-es-rsu-unsa" />

        <meta property="og:title" content="¿Qué es la RSU en la UNSA Arequipa? | Guía UniCali" />
        <meta property="og:description" content="Si tienes que cumplir con la RSU, aquí ves qué es la Responsabilidad Social Universitaria en la UNSA y cómo planificar tu proyecto." />
        <meta property="og:url" content="https://www.unicali.app/guias/que-es-rsu-unsa" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:image" content="https://www.unicali.app/og-image.png" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="¿Qué es la RSU en la UNSA Arequipa? | Guía UniCali" />
        <meta name="twitter:description" content="Qué es la Responsabilidad Social Universitaria en la UNSA y cómo planificar tu proyecto." />
        <meta name="twitter:image" content="https://www.unicali.app/og-image.png" />

        <script type="application/ld+json">{JSON.stringify(schemaMarkup)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <article className="section-hero">
        <div className="container" style={{ maxWidth: '800px' }}>
          <span className="section-label">Reglamento</span>
          
          <div className="reveal">
            <span className="meta-label">Gestión Social</span>
            <h1 style={{ marginTop: '2rem', fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontStyle: 'italic' }}>¿Qué es la RSU en la UNSA?</h1>
          </div>

          <div className="reveal stagger-1" style={{ marginTop: '5rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '1.9' }}>
            <p style={{ fontSize: '1.3rem', color: 'var(--text)', marginBottom: '3rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
              La Responsabilidad Social Universitaria (RSU) no es un simple trámite; es el compromiso ético de la universidad con la sociedad arequipeña.
            </p>

            <section style={{ marginBottom: '4rem' }}>
              <h2 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>Estructura del Proyecto</h2>
              <p>
                En el entorno de la UNSA, los proyectos de RSU buscan aplicar los conocimientos técnicos de cada carrera en la solución de problemas reales. 
                Ya seas de ingenierías, biomédicas o sociales, tu proyecto debe generar un cambio tangible en una comunidad específica.
              </p>
            </section>

            <section style={{ marginBottom: '4rem' }}>
              <h2 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>Tipos de Impacto</h2>
              <ul style={{ paddingLeft: '1.5rem', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <li><strong>Impacto Educativo:</strong> Talleres de capacitación y transferencia de conocimiento.</li>
                <li><strong>Impacto Ambiental:</strong> Campañas de sostenibilidad y gestión de residuos.</li>
                <li><strong>Impacto Social:</strong> Proyectos de salud pública, asesoría legal y apoyo comunitario.</li>
              </ul>
            </section>

            <section style={{ padding: '6rem 4rem', background: 'var(--bg-subtle)', borderLeft: '2px solid var(--primary)', marginTop: '8rem' }}>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Organiza tu Semestre</h3>
              <p style={{ marginBottom: '3rem' }}>
                Sabemos que el final del semestre es caótico entre exámenes y entregas de RSU. UniCali te permite centralizar tus recordatorios 
                y cronogramas para que no pierdas ni un solo crédito por falta de organización.
              </p>
              <Link to="/descargar" className="btn-minimal">
                Descargar UniCali
              </Link>
            </section>
          </div>
        </div>
      </article>
    </>
  );
};

export default GuideRSU;

import React from 'react';
import { Helmet } from 'react-helmet-async';

const title = 'Sobre mí | José Gabriel, estudiante de la UNSA que trabaja en UniCali';
const description = 'José Gabriel es estudiante de Economía en la UNSA y trabaja en la aplicación y en la web de UniCali desde hace más de un año.';
const canonical = 'https://www.unicali.app/sobre-mi';
const image = 'https://www.unicali.app/og-image.png';

const links = [
  { label: 'LinkedIn', href: 'https://linkedin.com/in/jose-gabriel-hm' },
  { label: 'GitHub', href: 'https://github.com/JOSETRA44' },
  { label: 'Mi web personal', href: 'https://chaupimayo.com' },
];

const AboutGabriel: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />

        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:image" content={image} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image} />
      </Helmet>

      <article className="section-hero">
        <div className="container" style={{ maxWidth: '850px' }}>
          <span className="section-label">Sobre mí</span>

          <div className="reveal">
            <span className="meta-label">UniCali</span>
            <h1 style={{ marginTop: '2rem', fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontStyle: 'italic' }}>
              José Gabriel Huanaco Muñoz
            </h1>
            <p style={{ color: 'var(--text-dim)', marginTop: '1rem', fontSize: '1.1rem', fontWeight: 300 }}>
              Estudiante de Economía en la UNSA · Arequipa
            </p>
          </div>

          <div className="reveal stagger-1" style={{ marginTop: '4rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '2' }}>
            <p style={{ marginBottom: '2rem' }}>
              Soy José Gabriel. Estudio Economía en la UNSA y soy becario de Pronabec.
            </p>
            <p style={{ marginBottom: '2rem' }}>
              Trabajo en UniCali desde hace más de un año, en la aplicación y en esta web. Es el proyecto al que le dedico mi tiempo fuera de clases.
            </p>
            <p>
              Soy de Challhuahuacho, en Cotabambas, Apurímac, y hablo quechua.
            </p>
          </div>

          <section className="reveal" style={{ marginTop: '5rem' }}>
            <h2 style={{ fontSize: '1.5rem', color: 'var(--text)', marginBottom: '1.5rem', fontFamily: 'var(--font-serif)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              En UniCali
            </h2>
            <div style={{ color: 'var(--text-dim)', fontWeight: 300, lineHeight: '2' }}>
              <p style={{ marginBottom: '2rem' }}>
                En la aplicación trabajo en lo que usan los estudiantes cada día para ver sus notas, llevar su promedio y buscar materiales de sus cursos.
              </p>
              <p>
                En la web trabajo en las páginas y en las herramientas que se abren desde el navegador, como la calculadora de notas y la malla curricular.
              </p>
            </div>
          </section>

          <section className="reveal" style={{ marginTop: '5rem' }}>
            <h2 style={{ fontSize: '1.5rem', color: 'var(--text)', marginBottom: '1.5rem', fontFamily: 'var(--font-serif)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Dónde encontrarme
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-link"
                  style={{ textTransform: 'none', letterSpacing: 'normal' }}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <p style={{ color: 'var(--text-dim)', fontWeight: 300, lineHeight: '2', marginTop: '2rem' }}>
              Esta es una página dentro de la web de UniCali. Mis demás proyectos están en mi web personal.
            </p>
          </section>
        </div>
      </article>
    </>
  );
};

export default AboutGabriel;

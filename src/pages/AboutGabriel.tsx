import React from 'react';
import { Helmet } from 'react-helmet-async';

const title = 'Sobre mí | Gabriel, estudiante de la UNSA que trabaja en UniCali';
const description = 'Conoce a Gabriel, estudiante de la UNSA que trabaja en la web de UniCali y construye proyectos abiertos en Arequipa.';
const canonical = 'https://www.unicali.app/sobre-mi';
const image = 'https://www.unicali.app/og-image.png';
const github = 'https://github.com/JOSETRA44';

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
        <div className="container" style={{ maxWidth: '850px', color: 'var(--text-dim)' }}>
          <header
            className="reveal"
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              padding: 'clamp(1.25rem, 5vw, 2.5rem)',
            }}
          >
            <span className="section-label meta-label">Sobre mí</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem', marginTop: '1.25rem' }}>
              <span
                aria-hidden="true"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: '80px',
                  height: '80px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--primary)',
                  fontFamily: 'var(--font-serif)',
                  fontSize: '2.5rem',
                  fontStyle: 'italic',
                }}
              >
                G
              </span>
              <div>
                <h1 style={{ margin: '0 0 0.5rem', fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontStyle: 'italic' }}>
                  Hola, soy Gabriel
                </h1>
                <a href={github}>@JOSETRA44</a>
              </div>
            </div>
          </header>

          <div className="reveal" style={{ marginTop: '3rem', fontWeight: 300, lineHeight: 2 }}>
            <p style={{ fontSize: '1.35rem', color: 'var(--text)', fontFamily: 'var(--font-serif)', fontStyle: 'italic', lineHeight: 1.5, marginBottom: '2rem' }}>
              Estudio en la UNSA, en Arequipa, y trabajo en la web de UniCali.
            </p>
            <p>Escribo y reviso los textos para que se entiendan. También reviso el diseño y pruebo la seguridad del sitio.</p>
            <p>Hacemos UniCali en equipo entre estudiantes. Esta es mi página personal.</p>
            <p style={{ color: 'var(--primary)', fontFamily: 'var(--font-serif)', fontSize: '1.25rem', fontStyle: 'italic' }}>
              Gabriel
            </p>
          </div>

          <section className="reveal" style={{ marginTop: '4.5rem' }}>
            <h2><span className="meta-label" aria-hidden="true">01</span> Qué hago en UniCali</h2>
            <div className="luxury-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11rem), 1fr))' }}>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <h3>Web y textos</h3>
                <p>Trabajo en la web y escribo los textos que lees en el sitio.</p>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <h3>Carga y diseño</h3>
                <p>Reviso que la página cargue bien y que se entienda lo que muestra.</p>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <h3>Seguridad</h3>
                <p>Pruebo la seguridad del sitio antes de publicar cambios.</p>
              </div>
            </div>
          </section>

          <section className="reveal" style={{ marginTop: '4.5rem' }}>
            <h2><span className="meta-label" aria-hidden="true">02</span> Qué más construyo</h2>
            <ul style={{ display: 'grid', gap: '0.75rem', paddingLeft: '1.25rem' }}>
              <li><a href={github + '/IAdetector-mcp'}>IAdetector</a> detecta texto generado por IA desde tu propio equipo.</li>
              <li><a href={github + '/openview'}>OpenView</a> es una plataforma espacial abierta para celulares derivada de Monado.</li>
              <li><a href={github + '/wacon-mcp'}>Wacon</a> controla WhatsApp desde la terminal y por MCP. Está publicado en npm.</li>
              <li><a href={github + '/minchay'}>Minchay</a> ofrece comida casera por suscripción con horarios programados.</li>
            </ul>
          </section>

          <section className="reveal" style={{ marginTop: '4.5rem' }}>
            <h2><span className="meta-label" aria-hidden="true">03</span> Cómo trabajo</h2>
            <ul style={{ display: 'grid', gap: '0.75rem', paddingLeft: '1.25rem' }}>
              <li>Escribo con palabras claras y de uso diario.</li>
              <li>Solo publico cifras si puedo mostrar de dónde salen.</li>
              <li>Doy un cambio por listo cuando lo veo funcionar en la página real.</li>
            </ul>
          </section>
        </div>
      </article>
    </>
  );
};

export default AboutGabriel;

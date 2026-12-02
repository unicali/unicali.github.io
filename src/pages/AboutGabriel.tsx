import React from 'react';
import { Helmet } from 'react-helmet-async';
import styles from './AboutGabriel.module.css';

const title = 'Sobre mí | José Gabriel, estudiante de la UNSA que trabaja en UniCali';
const description = 'José Gabriel es estudiante de Economía en la UNSA y trabaja en la aplicación y en la web de UniCali desde hace más de un año.';
const canonical = 'https://www.unicali.app/sobre-mi';
const image = 'https://www.unicali.app/og-image.png';

const personalSite = 'https://chaupimayo.com';

const links = [
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/jose-gabriel-hm',
    icon: <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>,
  },
  {
    label: 'GitHub',
    href: 'https://github.com/JOSETRA44',
    icon: <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.1-1.5 6.1-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.8 12.8 0 0 0-6.7 0C5.7 1.3 4.6 1.6 4.6 1.6a4.8 4.8 0 0 0-.1 3.6 5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.1 6.4 6.1 6.7a3.4 3.4 0 0 0-.9 2.6V22" />,
  },
  {
    label: 'Web personal',
    href: personalSite,
    icon: <>
      <circle cx="12" cy="12" r="10" />
      <ellipse cx="12" cy="12" rx="4" ry="10" />
      <path d="M2 12h20" />
    </>,
  },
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
        <div className={`container ${styles.layout}`}>
          <header className={`reveal ${styles.card}`}>
            <div className={styles.monogram} aria-hidden="true">JG</div>
            <h1>José Gabriel Huanaco Muñoz</h1>
            <p>Estudiante de Economía en la UNSA</p>

            <ul className={styles.socials} role="list">
              {links.map(({ label, href, icon }) => (
                <li key={href}>
                  <a href={href} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      {icon}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </header>

          <div className={`reveal ${styles.content}`}>
            <div className={styles.bio}>
              <span className="meta-label">Sobre mí</span>
              <p>Trabajo en la aplicación y en la web de UniCali desde hace más de un año.</p>
              <p>Estudio Economía en la UNSA y soy becario de Pronabec.</p>
            </div>

            <section aria-labelledby="en-unicali">
              <h2 id="en-unicali" className={styles.sectionTitle}>En UniCali</h2>
              <div className={styles.blocks}>
                <div className={styles.block}>
                  <h3>La aplicación</h3>
                  <p>Trabajo en las funciones que usas para ver tus notas, consultar tu promedio y encontrar materiales de tus cursos.</p>
                </div>
                <div className={styles.block}>
                  <h3>La web</h3>
                  <p>Trabajo en las páginas de UniCali y en herramientas que puedes usar en tu navegador, como la calculadora de notas y la malla curricular.</p>
                </div>
              </div>
            </section>

            <p className={styles.more}>Puedes ver mis demás proyectos en <a href={personalSite}>mi web personal</a>.</p>
          </div>
        </div>
      </article>
    </>
  );
};

export default AboutGabriel;

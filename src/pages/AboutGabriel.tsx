import React from 'react';
import { Helmet } from 'react-helmet-async';
import styles from './AboutGabriel.module.css';

const title = 'Sobre mí | José Gabriel Huanaco Muñoz';
const description = 'José Gabriel Huanaco Muñoz es estudiante de Economía en la UNSA y becario de Pronabec.';
const canonical = 'https://www.unicali.app/sobre-mi';
const image = 'https://www.unicali.app/images/jose-gabriel-huanaco-munoz-og.jpg';
const photoAlt = 'José Gabriel Huanaco Muñoz de pie junto a unas construcciones de piedra en un paisaje de sierra';

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'José Gabriel Huanaco Muñoz',
  description,
  url: canonical,
  image: 'https://www.unicali.app/images/jose-gabriel-huanaco-munoz.jpg',
  affiliation: {
    '@type': 'CollegeOrUniversity',
    name: 'Universidad Nacional de San Agustín',
  },
  sameAs: [
    'https://linkedin.com/in/jose-gabriel-hm',
    'https://github.com/JOSETRA44',
  ],
};

const personalSite = 'https://chaupimayo.com';

// LinkedIn y GitHub: Simple Icons 11.15.0. Globo: Bootstrap Icons 1.13.1 (MIT).
const links = [
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/jose-gabriel-hm',
    viewBox: '0 0 24 24',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  {
    label: 'GitHub',
    href: 'https://github.com/JOSETRA44',
    viewBox: '0 0 24 24',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  {
    label: 'Web personal',
    href: personalSite,
    viewBox: '0 0 16 16',
    path: 'M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0M2.04 4.326c.325 1.329 2.532 2.54 3.717 3.19.48.263.793.434.743.484q-.121.12-.242.234c-.416.396-.787.749-.758 1.266.035.634.618.824 1.214 1.017.577.188 1.168.38 1.286.983.082.417-.075.988-.22 1.52-.215.782-.406 1.48.22 1.48 1.5-.5 3.798-3.186 4-5 .138-1.243-2-2-3.5-2.5-.478-.16-.755.081-.99.284-.172.15-.322.279-.51.216-.445-.148-2.5-2-1.5-2.5.78-.39.952-.171 1.227.182.078.099.163.208.273.318.609.304.662-.132.723-.633.039-.322.081-.671.277-.867.434-.434 1.265-.791 2.028-1.12.712-.306 1.365-.587 1.579-.88A7 7 0 1 1 2.04 4.327Z',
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
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={photoAlt} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image} />
        <meta name="twitter:image:alt" content={photoAlt} />

        <script type="application/ld+json">{JSON.stringify(personJsonLd)}</script>
      </Helmet>

      <article className={styles.page}>
        <div className={styles.layout}>
          <figure className={styles.photo}>
            <img
              src="/images/jose-gabriel-huanaco-munoz-1024.jpg"
              srcSet="/images/jose-gabriel-huanaco-munoz-640.jpg 640w, /images/jose-gabriel-huanaco-munoz-1024.jpg 1024w, /images/jose-gabriel-huanaco-munoz.jpg 1600w"
              sizes="(min-width: 48rem) calc(100vw - 4rem), calc(100vw - 2rem)"
              width="1600"
              height="1200"
              alt={photoAlt}
              fetchPriority="high"
              decoding="async"
            />
          </figure>

          <header className={styles.card}>
            <div className={styles.identity}>
              <h1>José Gabriel Huanaco Muñoz</h1>
              <p>Estudiante de Economía en la UNSA · Becario de Pronabec</p>
            </div>

            <ul className={styles.socials} role="list">
              {links.map(({ label, href, viewBox, path }) => (
                <li key={href}>
                  <a href={href} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">
                    <svg aria-hidden="true" width="24" height="24" viewBox={viewBox} fill="currentColor">
                      <path d={path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </header>

          <section className={styles.bio}>
            <p>Hola, soy José Gabriel. Me interesa la tecnología: en mi tiempo libre programo y construyo herramientas digitales pensadas para estudiantes como yo.</p>
          </section>
        </div>
      </article>
    </>
  );
};

export default AboutGabriel;

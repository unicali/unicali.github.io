import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

/*
 * Search Console (dic 2026): «que es un tif», «que es tif en la universidad» y
 * «tif unsa» salen en posición 3 a 6 casi sin clics, porque Google ya responde
 * arriba. La página da la definición en la primera frase y lo que no cabe en
 * ese resumen: partes, calificación y fuentes de la UNSA.
 */
const PAGE_URL = 'https://www.unicali.app/guias/que-es-un-tif-unsa';
const TITLE = 'Qué es un TIF (Trabajo de Investigación Formativa) | UNSA';
const DESCRIPTION =
  'El TIF es el Trabajo de Investigación Formativa que haces dentro de un curso. Mira qué partes tiene y cómo se califica en la UNSA.';

const SOURCES = [
  {
    label: 'Guía para el trabajo de investigación formativa, Escuela de Literatura y Lingüística, UNSA (2023)',
    url: 'https://ffh.unsa.edu.pe/literatura/wp-content/uploads/sites/4/2023/12/MANUAL-DE-GUIAS-DE-INVESTIGACION-FORMATIVA.pdf',
  },
  {
    label: 'Sílabo de Metodología del Trabajo Académico, Facultad de Economía, UNSA (2025-B)',
    url: 'https://fec.unsa.edu.pe/wp-content/uploads/2025/10/SILABO-470-METODOLOGIA-DEL-TRABAJO-ACADEMICO-Ano-2025-Ciclo-B.pdf',
  },
];

const PARTS = [
  'Resumen y palabras clave',
  'Introducción, problema, justificación y objetivos',
  'Marco teórico',
  'Conclusiones',
  'Referencias en normas APA',
  'Presentación o exposición del trabajo',
];

/* Mismo texto en la página y en el JSON-LD. */
const FAQ = [
  {
    question: '¿Qué significa TIF en la universidad?',
    answer:
      'TIF significa Trabajo de Investigación Formativa. Es un trabajo de investigación corto que haces dentro de un curso para aprender a investigar.',
  },
  {
    question: '¿El TIF se hace en grupo?',
    answer:
      'Casi siempre. Lo hacen los estudiantes del curso en grupos, y algunos cursos fijan cuántos integrantes tiene cada grupo.',
  },
  {
    question: '¿Qué partes tiene un TIF?',
    answer:
      'Depende del curso. Las más comunes son resumen, introducción con problema y objetivos, marco teórico, conclusiones y referencias en APA.',
  },
  {
    question: '¿Cómo se califica el TIF?',
    answer:
      'El docente usa una rúbrica de 0 a 20 que pone puntos a cada parte. El sílabo dice en qué evaluación del curso entra esa nota.',
  },
];

const SCHEMA = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article',
      headline: '¿Qué es un TIF en la universidad?',
      description: DESCRIPTION,
      url: PAGE_URL,
      inLanguage: 'es-PE',
      dateModified: '2026-12-19',
      publisher: { '@type': 'Organization', name: 'UniCali', url: 'https://www.unicali.app' },
      citation: SOURCES.map((s) => s.url),
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ],
});

const h2Style: React.CSSProperties = { fontSize: '2rem', color: 'var(--primary)', marginBottom: '1.5rem' };

const GuideTIF: React.FC = () => (
  <>
    <Helmet>
      <title>{TITLE}</title>
      <meta name="description" content={DESCRIPTION} />
      <link rel="canonical" href={PAGE_URL} />

      <meta property="og:title" content={TITLE} />
      <meta property="og:description" content={DESCRIPTION} />
      <meta property="og:url" content={PAGE_URL} />
      <meta property="og:type" content="article" />
      <meta property="og:site_name" content="UniCali" />
      <meta property="og:image" content="https://www.unicali.app/og-image.png" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={TITLE} />
      <meta name="twitter:description" content={DESCRIPTION} />
      <meta name="twitter:image" content="https://www.unicali.app/og-image.png" />

      <script type="application/ld+json">{SCHEMA}</script>
    </Helmet>

    <article className="section-hero">
      <div className="container" style={{ maxWidth: '800px' }}>
        <span className="section-label">Guía UNSA</span>

        <div className="reveal">
          <h1 style={{ marginTop: '2rem', fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontStyle: 'italic' }}>
            ¿Qué es un TIF en la universidad?
          </h1>
        </div>

        <div className="reveal stagger-1" style={{ marginTop: '4rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '1.9' }}>
          <p style={{ fontSize: '1.3rem', color: 'var(--text)', marginBottom: '3rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
            El TIF es el Trabajo de Investigación Formativa. Es un trabajo de investigación corto que
            haces dentro de un curso, casi siempre en grupo, y que tu docente califica con una rúbrica
            de 0 a 20.
          </p>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Qué tipo de trabajo es</h2>
            <p>
              Puede ser un ensayo, una monografía o una investigación pequeña. Lo decide el docente y lo
              escribe en el sílabo del curso. Por ejemplo, el sílabo de Metodología del Trabajo Académico
              de la Facultad de Economía (2025-B) pide como investigación formativa un ensayo.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Partes de un TIF</h2>
            <p>Cada curso pide su formato. Estas son las partes que más se repiten en las guías de la UNSA.</p>
            <ol style={{ paddingLeft: '1.5rem', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {PARTS.map((part) => (
                <li key={part}>{part}</li>
              ))}
            </ol>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Cómo se califica</h2>
            <p>
              El docente usa una rúbrica de 0 a 20 con puntos para cada parte. En la guía de la Escuela de
              Literatura y Lingüística, por ejemplo, de 15 a 20 es aprobado, de 11 a 14 es aprobado con
              observaciones y de 0 a 10 es desaprobado. Algunos cursos ponen 0 si el índice de similitud
              con otros textos pasa del 20 %.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Esa nota entra en la evaluación que diga el sílabo, casi siempre en la evaluación continua.
              Para ver cuánto pesa en tu nota final usa la{' '}
              <Link to="/herramientas/calculadora-unsa">calculadora de notas UNSA</Link>.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Preguntas frecuentes</h2>
            {FAQ.map((item) => (
              <div key={item.question} style={{ marginTop: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text)', margin: 0 }}>{item.question}</h3>
                <p style={{ marginTop: '0.5rem' }}>{item.answer}</p>
              </div>
            ))}
          </section>

          <section style={{ fontSize: '0.9rem' }}>
            <h2 style={{ ...h2Style, fontSize: '1.2rem' }}>Fuentes</h2>
            <ul style={{ paddingLeft: '1.2rem' }}>
              {SOURCES.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: '1rem' }}>
              Revisado el 19 de diciembre de 2026. Cada escuela puede pedirlo distinto, así que manda lo
              que diga tu sílabo.
            </p>
          </section>
        </div>
      </div>
    </article>
  </>
);

export default GuideTIF;

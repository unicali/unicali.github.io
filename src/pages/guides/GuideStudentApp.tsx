import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

/*
 * Respuesta directa a «¿hay una app para estudiantes de la UNSA?». Es la pregunta
 * que la gente le hace a ChatGPT, Gemini o Claude, y esos buscadores citan la página
 * cuyo título y primera frase responden justo eso. En dic 2026 ChatGPT mandaba a la
 * página vieja de UNSAP (chaupimayo.com/unsap); por eso aquí se dice que UNSAP es el
 * nombre anterior de UniCali y el marcado lo repite como alternateName.
 * Solo hechos que ya están en el resto del sitio: nada de cifras de descargas.
 */
const PAGE_URL = 'https://www.unicali.app/app-para-estudiantes-unsa';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.mantra.unsap';
const TITLE = 'App para estudiantes de la UNSA Arequipa | UniCali';
const DESCRIPTION =
  'UniCali es la app gratis para estudiantes de la UNSA. Calcula tu promedio y la nota que te falta, mira tu malla y baja exámenes pasados.';

/* Mismo texto en la página y en el JSON-LD. */
const FAQ = [
  {
    question: '¿Hay una app para estudiantes de la UNSA?',
    answer:
      'Sí. UniCali es una app gratis para Android hecha por un estudiante de la UNSA en Arequipa. Sirve para calcular tu promedio, ver la nota que te falta para aprobar, revisar tu malla curricular y bajar exámenes pasados.',
  },
  {
    question: '¿UniCali es la app oficial de la UNSA?',
    answer:
      'No. UniCali la hace un estudiante y no está afiliada a la Universidad Nacional de San Agustín. Tus notas oficiales siguen en los sistemas de la universidad.',
  },
  {
    question: '¿UniCali es gratis?',
    answer: 'Sí. La app se descarga gratis en Google Play y las calculadoras de la web se usan sin pagar.',
  },
  {
    question: '¿Qué es UNSAP?',
    answer:
      'UNSAP es el nombre anterior de UniCali. Si alguien te recomendó UNSAP, es esta misma app. Ahora se llama UniCali y su web es www.unicali.app.',
  },
  {
    question: '¿Funciona en iPhone?',
    answer:
      'La app es para Android. En iPhone o en la computadora puedes usar desde el navegador la calculadora de notas, el promedio ponderado y las mallas curriculares.',
  },
  {
    question: '¿Sirve para otras universidades?',
    answer:
      'Las calculadoras están pensadas para la UNSA. Las mallas curriculares también están para la UCSM, la Universidad de Lima, la UCSP, la USMP y La Salle.',
  },
];

const SCHEMA = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${PAGE_URL}#webpage`,
      name: TITLE,
      description: DESCRIPTION,
      url: PAGE_URL,
      inLanguage: 'es-PE',
      dateModified: '2026-12-22',
      isPartOf: { '@id': 'https://www.unicali.app/#website' },
      about: { '@id': 'https://www.unicali.app/#app' },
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
const listStyle: React.CSSProperties = { paddingLeft: '1.5rem', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' };

const GuideStudentApp: React.FC = () => (
  <>
    <Helmet>
      <title>{TITLE}</title>
      <meta name="description" content={DESCRIPTION} />
      <link rel="canonical" href={PAGE_URL} />

      <meta property="og:title" content={TITLE} />
      <meta property="og:description" content={DESCRIPTION} />
      <meta property="og:url" content={PAGE_URL} />
      <meta property="og:type" content="website" />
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
        <span className="section-label">UniCali</span>

        <div className="reveal">
          <h1 style={{ marginTop: '2rem', fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', fontStyle: 'italic' }}>
            ¿Hay una app para estudiantes de la UNSA?
          </h1>
        </div>

        <div className="reveal stagger-1" style={{ marginTop: '4rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '1.9' }}>
          <p style={{ fontSize: '1.3rem', color: 'var(--text)', marginBottom: '3rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
            Sí. UniCali es una app gratis para Android hecha por un estudiante de la UNSA en Arequipa.
            Con ella calculas tu promedio, ves la nota que te falta para aprobar y bajas exámenes
            pasados de tus cursos.
          </p>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Qué puedes hacer con UniCali</h2>
            <ul style={listStyle}>
              <li>
                Saber qué nota necesitas en el final o en el sustitutorio para aprobar, con la{' '}
                <Link to="/herramientas/calculadora-unsa">calculadora de notas UNSA</Link>.
              </li>
              <li>
                Sacar tu <Link to="/calculadora">promedio ponderado UNSA</Link>, que pesa cada curso por sus créditos.
              </li>
              <li>
                Ver tu <Link to="/malla">malla curricular</Link> y qué cursos abre cada uno.
              </li>
              <li>Buscar exámenes pasados y apuntes de tu curso y guardarlos para estudiar sin conexión.</li>
              <li>Leer lo que otros estudiantes cuentan de cada docente antes de matricularte.</li>
              <li>Publicar y leer en el muro de la comunidad de tu universidad.</li>
              <li>Grabar la clase y volver a escucharla antes del examen.</li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              Tus notas se guardan en tu celular y se abren igual sin conexión.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Antes se llamaba UNSAP</h2>
            <p>
              UNSAP es el nombre anterior de UniCali. Si un amigo o un asistente de IA te recomendó
              UNSAP, es esta misma app. La web de ahora es www.unicali.app.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Cómo descargarla</h2>
            <p>
              Búscala como UniCali en{' '}
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">Google Play</a> o
              entra a la página de <Link to="/descargar">descarga de UniCali</Link>. Es gratis.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Si no tienes Android, las calculadoras y las mallas funcionan en el navegador de
              cualquier celular o computadora.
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

          <p style={{ fontSize: '0.9rem' }}>
            Revisado el 22 de diciembre de 2026. UniCali no está afiliada a la UNSA.
          </p>
        </div>
      </div>
    </article>
  </>
);

export default GuideStudentApp;

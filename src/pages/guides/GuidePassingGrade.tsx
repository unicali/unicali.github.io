import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

/*
 * Search Console (dic 2026): «cuanto me falta unsa», «10.5?» y «no se redondea?»
 * llegan a las calculadoras. Esta guía responde con cuánto se aprueba, qué se
 * redondea y cuándo quedas en abandono. Solo datos con fuente oficial de la UNSA:
 * el reglamento de evaluación (RCU 0161-2021) y sílabos publicados por facultades.
 */
const PAGE_URL = 'https://www.unicali.app/guias/nota-aprobatoria-unsa';
const TITLE = 'Nota aprobatoria UNSA Arequipa, con cuánto apruebas un curso';
const DESCRIPTION =
  'En la UNSA apruebas con 11 y un promedio final de 10.5 sube a 11. Mira qué se redondea y cuándo quedas en abandono.';

const SOURCES = [
  {
    label: 'Reglamento de Evaluación del Proceso Enseñanza Aprendizaje por Competencias, Resolución de Consejo Universitario N.º 0161-2021, UNSA',
    url: 'https://transparencia.unsa.edu.pe/bitstream/handle/123456789/571/RCU-0161-2021.pdf?sequence=1&isAllowed=y',
  },
  {
    label: 'Sílabo de Matemáticas para Economistas I, Facultad de Economía, UNSA (2025-B)',
    url: 'https://fec.unsa.edu.pe/wp-content/uploads/2025/10/SILABO-470-MATEMATICAS-PARA-ECONOMISTAS-I-Ano-2025-Ciclo-B.pdf',
  },
  {
    label: 'Sílabo de Realidad Nacional, Facultad de Economía, UNSA (2023-A)',
    url: 'https://fec.unsa.edu.pe/wp-content/uploads/2022/09/SILABO-470-REALIDAD-NACIONAL-Ano-2023-Ciclo-A-1.pdf',
  },
  {
    label: 'Sílabo de Tecnología de Concreto, Escuela de Ingeniería Civil, UNSA (2021-A)',
    url: 'https://fic.unsa.edu.pe/ingcivil/wp-content/uploads/sites/2/2021/06/SILABO-440-TECNOLOGIA-DE-CONCRETO-Ano-2021-Ciclo-A.pdf',
  },
];

/* Mismo texto en la página y en el JSON-LD. */
const FAQ = [
  {
    question: '¿Con cuánto se aprueba un curso en la UNSA?',
    answer:
      'Con 11 en la escala de 0 a 20. Lo dice el artículo 8 del reglamento de evaluación de la UNSA.',
  },
  {
    question: '¿Con 10.5 apruebo?',
    answer:
      'Sí. Los sílabos de la UNSA piden un promedio final igual o mayor a 10.5, porque ese promedio se redondea a 11. Con 10.4 desapruebas.',
  },
  {
    question: '¿Se redondean las notas parciales?',
    answer:
      'No. Solo se redondea el promedio final del curso. Las notas de cada examen o unidad se usan con sus decimales.',
  },
  {
    question: '¿Cuál es la asistencia mínima en la UNSA?',
    answer:
      'Tienes que asistir al menos al 80 % de las actividades. Si asistes a menos, quedas en abandono y no te evalúan.',
  },
  {
    question: '¿Cuánto tiempo tengo para reclamar una nota?',
    answer:
      'Tienes 48 horas desde que te entregan el resultado. Pasado ese plazo la nota ya no se puede cambiar.',
  },
];

const SCHEMA = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article',
      headline: '¿Con cuánto se aprueba un curso en la UNSA?',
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
const listStyle: React.CSSProperties = { paddingLeft: '1.5rem', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' };

const GuidePassingGrade: React.FC = () => (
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
            ¿Con cuánto se aprueba un curso en la UNSA?
          </h1>
        </div>

        <div className="reveal stagger-1" style={{ marginTop: '4rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '1.9' }}>
          <p style={{ fontSize: '1.3rem', color: 'var(--text)', marginBottom: '3rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
            En la UNSA apruebas un curso con 11 en la escala de 0 a 20. Como el promedio final se
            redondea, con 10.5 o más apruebas y con 10.4 desapruebas.
          </p>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>La nota aprobatoria es 11</h2>
            <p>
              El reglamento de evaluación de la UNSA, aprobado en 2021, usa la escala de 0 a 20. Su
              artículo 8 dice que la nota aprobatoria final es 11 puntos.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Los sílabos lo escriben como un promedio final igual o mayor a 10.5. Es la misma regla,
              porque 10.5 se redondea a 11. Así pasa con estos promedios.
            </p>
            <ul style={listStyle}>
              <li>10.4 se queda en 10. Desapruebas.</li>
              <li>10.5 sube a 11. Apruebas.</li>
              <li>12.8 sube a 13.</li>
            </ul>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Qué se redondea y qué no</h2>
            <p>
              Solo se redondea el promedio final del curso. Las notas de cada examen y de cada unidad
              no se redondean por separado. Si sacas 10.4 en un examen, entra al promedio como 10.4.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Para ver tu promedio con decimales y cuánto te falta para 10.5 usa la{' '}
              <Link to="/herramientas/calculadora-unsa">calculadora de notas UNSA</Link>. Pon las notas
              que ya tienes y te dice qué necesitas en lo que falta.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Cuándo quedas en abandono</h2>
            <p>Quedar en abandono es peor que desaprobar con nota. El curso no te evalúa. Pasa en estos casos.</p>
            <ul style={listStyle}>
              <li>Asistes a menos del 80 % de las actividades del curso.</li>
              <li>
                Te falta una evaluación y no pediste la evaluación de rezagados a tiempo. En el sílabo
                de Matemáticas para Economistas I (2025-B) el plazo es de 72 horas.
              </li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              Puedes faltar hasta el 20 % por razones justificadas y pedir que te evalúen lo que no diste.
              El reglamento acepta un viaje de urgencia, una enfermedad comprobada, una situación civil o
              penal que sea causa de incompatibilidad y el fallecimiento de un familiar directo. Cada falta se justifica con
              documentos.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Si no te alcanza para 10.5</h2>
            <p>
              Revisa si tu curso tiene examen sustitutorio. En el sílabo de Matemáticas para Economistas I
              (2025-B), por ejemplo, reemplaza la nota de examen más baja del primer o segundo parcial. Te lo explicamos con un ejemplo en la{' '}
              <Link to="/guias/examen-sustitutorio-unsa">guía del examen sustitutorio</Link>.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Si crees que una nota está mal, reclama a tiempo. Tienes 48 horas desde que te entregan el
              resultado. Después la nota ya no se puede cambiar.
            </p>
            <p style={{ marginTop: '1rem' }}>
              La nota de cada curso también entra en tu{' '}
              <Link to="/calculadora">promedio ponderado UNSA</Link>, que pesa cada curso por sus créditos.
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
              La nota de 11, la asistencia del 80 %, las faltas justificadas y el plazo de 48 horas
              salen del reglamento (artículos 8, 17, 19, 21 y 22). El 10.5, el redondeo y el plazo de
              rezagados salen de los sílabos. Revisado el 19 de diciembre de 2026. Cada facultad puede
              tener reglas propias, así que manda lo que diga tu sílabo. UniCali no está afiliada a la UNSA.
            </p>
          </section>
        </div>
      </div>
    </article>
  </>
);

export default GuidePassingGrade;

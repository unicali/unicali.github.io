import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

/*
 * Guía del examen sustitutorio. El reglamento de evaluación de la UNSA
 * (RCU 0161-2021) no lo regula. Las reglas salen de los sílabos, así que la
 * página cita el sílabo 2025-B de la Facultad de Economía y avisa que cada
 * curso puede tener las suyas. El ejemplo usa los mismos porcentajes que la
 * calculadora de notas (20 % continua y 13 %, 13 % y 14 % de examen).
 */
const PAGE_URL = 'https://www.unicali.app/guias/examen-sustitutorio-unsa';
const TITLE = 'Examen sustitutorio UNSA, qué nota reemplaza y cuándo se da';
const DESCRIPTION =
  'Según los sílabos de la UNSA, el sustitutorio reemplaza tu examen más bajo del primer o segundo parcial. Mira quién lo da y un ejemplo con números.';

const SOURCES = [
  {
    label: 'Sílabo de Matemáticas para Economistas I, Facultad de Economía, UNSA (2025-B)',
    url: 'https://fec.unsa.edu.pe/wp-content/uploads/2025/10/SILABO-470-MATEMATICAS-PARA-ECONOMISTAS-I-Ano-2025-Ciclo-B.pdf',
  },
  {
    label: 'Sílabo de Ciudadanía e Interculturalidad, Facultad de Economía, UNSA (2022-B)',
    url: 'https://fec.unsa.edu.pe/wp-content/uploads/2022/09/SILABO-470-CIUDADANIA-E-INTERCULTURALIDAD-Ano-2022-Ciclo-B-5.pdf',
  },
  {
    label: 'Reglamento de Evaluación del Proceso Enseñanza Aprendizaje por Competencias, Resolución de Consejo Universitario N.º 0161-2021, UNSA',
    url: 'https://transparencia.unsa.edu.pe/bitstream/handle/123456789/571/RCU-0161-2021.pdf?sequence=1&isAllowed=y',
  },
];

/* Ejemplo: continua 11 en las tres unidades, exámenes 6, 10 y 10. */
const EXAMPLE = [
  { label: 'Evaluación continua (tres unidades)', weight: 60, before: 11, after: 11 },
  { label: 'Primer examen', weight: 13, before: 6, after: 14 },
  { label: 'Segundo examen', weight: 13, before: 10, after: 10 },
  { label: 'Tercer examen', weight: 14, before: 10, after: 10 },
];
const total = (key: 'before' | 'after') =>
  Math.round(EXAMPLE.reduce((sum, row) => sum + (row.weight * row[key]) / 100, 0) * 100) / 100;
const BEFORE = total('before'); // 10.08
const AFTER = total('after'); // 11.12

/* Mismo texto en la página y en el JSON-LD. */
const FAQ = [
  {
    question: '¿Qué nota reemplaza el examen sustitutorio en la UNSA?',
    answer:
      'En el sílabo 2025-B de la Facultad de Economía reemplaza la nota de examen más baja entre el primer y el segundo parcial. No reemplaza el tercer examen ni la evaluación continua.',
  },
  {
    question: '¿Si saco menos en el sustitutorio pierdo puntos?',
    answer:
      'Puede pasar. Ese sílabo dice que la nota del sustitutorio reemplaza a la otra cualquiera que sea. Si sacas menos, tu promedio baja.',
  },
  {
    question: '¿Cuándo se da el examen sustitutorio?',
    answer:
      'En el último mes del semestre. Lo das si tú lo pides y el docente lo toma. La fecha sale en el cronograma de tu curso.',
  },
  {
    question: '¿Puedo dar el sustitutorio si estoy en abandono?',
    answer:
      'No. Si quedaste en abandono, por ejemplo por asistir a menos del 80 % de las clases, no tienes derecho al sustitutorio.',
  },
];

const SCHEMA = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Article',
      headline: 'Examen sustitutorio en la UNSA, qué nota reemplaza',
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
const cell: React.CSSProperties = { padding: '0.4rem 0.5rem 0.4rem 0' };

const GuideMakeupExam: React.FC = () => (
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
            Examen sustitutorio en la UNSA, qué nota reemplaza
          </h1>
        </div>

        <div className="reveal stagger-1" style={{ marginTop: '4rem', color: 'var(--text-dim)', fontWeight: 300, lineHeight: '1.9' }}>
          <p style={{ fontSize: '1.3rem', color: 'var(--text)', marginBottom: '3rem', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
            El examen sustitutorio es un examen extra al final del semestre. En sílabos de la UNSA como el
            de la Facultad de Economía (2025-B), su nota reemplaza la nota de examen más baja entre el
            primer y el segundo parcial. No reemplaza el tercer examen ni la evaluación continua.
          </p>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Las reglas del sustitutorio</h2>
            <p>
              El reglamento de evaluación de la UNSA no regula el sustitutorio. Cada sílabo dice cómo se
              toma. Estas son las reglas del sílabo de Matemáticas para Economistas I de la Facultad de
              Economía (2025-B).
            </p>
            <ul style={listStyle}>
              <li>El docente lo toma en el último mes del semestre.</li>
              <li>Lo das solo si tú lo pides.</li>
              <li>Su nota reemplaza la nota de examen más baja del primer o segundo parcial.</li>
              <li>No reemplaza el examen del tercer parcial.</li>
              <li>No reemplaza ninguna nota de evaluación continua.</li>
              <li>La nota que saques reemplaza a la otra aunque sea menor.</li>
              <li>Si estás en abandono no tienes derecho a darlo.</li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              Otros sílabos lo escriben distinto. El de Ciudadanía e Interculturalidad (2022-B), por
              ejemplo, da dos versiones de qué nota reemplaza en el mismo documento. Lee el punto de requisitos de aprobación de tu
              sílabo antes de pedirlo.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Ejemplo con números</h2>
            <p>
              Un estudiante tiene 11 de evaluación continua en las tres unidades y 6, 10 y 10 en los tres
              exámenes. Con los porcentajes del sílabo de ejemplo su promedio es {BEFORE.toFixed(2)} y
              desaprueba. Da el sustitutorio y saca 14.
            </p>
            <table style={{ width: '100%', margin: '1.5rem 0', borderCollapse: 'collapse' }}>
              <caption style={{ textAlign: 'left', marginBottom: '0.75rem' }}>
                Antes y después del sustitutorio
              </caption>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th scope="col" style={cell}>Evaluación</th>
                  <th scope="col" style={cell}>Porcentaje</th>
                  <th scope="col" style={cell}>Antes</th>
                  <th scope="col" style={cell}>Después</th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLE.map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={cell}>{row.label}</td>
                    <td style={cell}>{row.weight} %</td>
                    <td style={cell}>{row.before}</td>
                    <td style={cell}>{row.after}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>Promedio final</th>
                  <td style={cell}>100 %</td>
                  <td style={cell}>{BEFORE.toFixed(2)}</td>
                  <td style={cell}>{AFTER.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
            <p>
              El 14 reemplaza al 6, que es la nota más baja entre el primer y el segundo examen. El promedio
              sube a {AFTER.toFixed(2)}, que se redondea a 11, y aprueba. Si hubiera sacado 4, el 4
              reemplazaría al 6 y el promedio bajaría a 9.82.
            </p>
            <p style={{ marginTop: '1rem' }}>
              Para hacer la cuenta con tus notas usa la{' '}
              <Link to="/herramientas/calculadora-unsa">calculadora de notas UNSA</Link>. Cambia la nota
              del examen que reemplazarías y mira si llegas a 10.5. Por qué 10.5 basta lo explica la{' '}
              <Link to="/guias/nota-aprobatoria-unsa">guía de la nota aprobatoria</Link>.
            </p>
          </section>

          <section style={{ marginBottom: '4rem' }}>
            <h2 style={h2Style}>Antes de pedirlo</h2>
            <ul style={listStyle}>
              <li>Mira qué nota necesitas en el sustitutorio para llegar a 10.5.</li>
              <li>Piensa si puedes sacar más que tu examen más bajo. Si sacas menos, pierdes puntos.</li>
              <li>Revisa tu asistencia. Con menos del 80 % quedas en abandono y no puedes darlo.</li>
              <li>Confirma la fecha en el cronograma del sílabo.</li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              La nota final del curso entra después en tu{' '}
              <Link to="/calculadora">promedio ponderado UNSA</Link> del semestre.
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
              Las reglas salen del punto 9.5 del sílabo 2025-B. La asistencia del 80 % sale del artículo 17
              del reglamento. Revisado el 19 de diciembre de 2026. Cada curso puede tener reglas propias,
              así que manda lo que diga tu sílabo. UniCali no está afiliada a la UNSA.
            </p>
          </section>
        </div>
      </div>
    </article>
  </>
);

export default GuideMakeupExam;

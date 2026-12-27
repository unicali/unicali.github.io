import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import programIndex from '../../data/programs.json';
import { SITE_URL } from '../../data/routes';

/*
 * Search Console (dic 2026): «ponderado unsa», «promedio ponderado unsa» y
 * «promedio unsa» caían en la calculadora de un curso, que no saca el ponderado.
 * Esta página es la que responde esas búsquedas, así que explica la fórmula y
 * resuelve las dudas con el mismo texto visible y en el JSON-LD.
 */
const EXAMPLE = [
  { course: 'Cálculo I', credits: 4, grade: 14 },
  { course: 'Física I', credits: 4, grade: 12 },
  { course: 'Comunicación', credits: 2, grade: 16 },
];
const EXAMPLE_CREDITS = EXAMPLE.reduce((sum, row) => sum + row.credits, 0);
const EXAMPLE_POINTS = EXAMPLE.reduce((sum, row) => sum + row.credits * row.grade, 0);
const EXAMPLE_AVERAGE = (EXAMPLE_POINTS / EXAMPLE_CREDITS).toFixed(2);

const FAQ = [
  {
    question: '¿Cómo se calcula el promedio ponderado en la UNSA?',
    answer:
      'Multiplica la nota de cada curso por sus créditos y suma los resultados. Después divide esa suma entre el total de créditos de los cursos que llevaste.',
  },
  {
    question: '¿Por qué un curso pesa más que otro en el promedio?',
    answer:
      'Porque el peso de cada curso son sus créditos. Un curso de 4 créditos cuenta el doble que uno de 2 créditos.',
  },
  {
    question: '¿Qué es el promedio ponderado acumulado?',
    answer:
      'Es la misma cuenta con todos los cursos que llevaste desde el primer semestre, no solo los del semestre actual.',
  },
  {
    question: '¿Qué nota necesito en los cursos que me faltan?',
    answer:
      'Entra a la página de tu carrera, pon las notas que ya tienes y deja vacías las que faltan. Te dice qué nota necesitas en esos cursos para llegar a la nota aprobatoria.',
  },
  {
    question: '¿En qué se diferencia de la nota final de un curso?',
    answer:
      'La nota final de un curso sale de la continua y los exámenes de sus tres unidades. El promedio ponderado junta las notas finales de todos tus cursos. Para la nota final de un solo curso hay otra herramienta de UniCali.',
  },
  {
    question: '¿El resultado es oficial?',
    answer:
      'No. Es una cuenta hecha con los créditos del plan de estudios oficial. La nota que vale es la que registra la UNSA.',
  },
];

/**
 * Índice del clúster programático: /calculadora.
 *
 * Cumple dos funciones que no se solapan. Para el estudiante, es la página desde
 * la que encuentra su carrera. Para el rastreador, es el nodo que conecta las 58
 * páginas con el resto del sitio: sin un índice enlazado desde la navegación,
 * las páginas programáticas dependerían solo del sitemap, y las páginas
 * huérfanas son la causa más común de que este tipo de contenido no se indexe.
 *
 * Ojo con la palabra «calculadora»: con la URL /calculadora, Google ponía esta
 * página (posición 7-10) en las búsquedas «calculadora (de) notas unsa», que son
 * de /herramientas/calculadora-unsa, y las dos se quitaban fuerza. Por eso el
 * título, el H1 y el texto hablan de «promedio ponderado», no de «calculadora».
 *
 * Además tiene intención de búsqueda propia ("calculadora de notas UNSA por
 * carrera"), así que no es solo plumbing.
 */
export default function CalculatorHub() {
  const programs = programIndex.programs;
  const canonical = `${SITE_URL}/calculadora`;
  const title = 'Promedio ponderado UNSA Arequipa por carrera | UniCali';
  const description =
    'Calcula tu promedio ponderado de la UNSA Arequipa con los créditos oficiales de tu carrera. ' +
    'Elige tu escuela y pon tus notas del semestre.';

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Promedio ponderado UNSA', item: canonical },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
      {
        '@type': 'ItemList',
        name: 'Promedio ponderado por escuela profesional de la UNSA',
        numberOfItems: programs.length,
        itemListElement: programs.map((program, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: program.name,
          url: SITE_URL + program.path,
        })),
      },
    ],
  };

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="UniCali" />
        <meta property="og:locale" content="es_PE" />
        <meta property="og:image" content={`${SITE_URL}/og-image.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      </Helmet>

      <article className="section-hero">
        <div className="container" style={{ maxWidth: '900px' }}>
          <nav
            aria-label="Migas de pan"
            style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '2rem' }}
          >
            <Link to="/">Inicio</Link> <span aria-hidden="true">/</span>{' '}
            <span>Promedio ponderado UNSA</span>
          </nav>

          <div className="reveal">
            <span className="meta-label">UNSA · Plan 2025</span>
            <h1
              style={{
                fontSize: 'clamp(2rem, 6vw, 3.6rem)',
                fontStyle: 'italic',
                marginTop: '1.5rem',
              }}
            >
              Promedio ponderado UNSA por carrera
            </h1>
          </div>

          <div
            className="reveal stagger-1"
            style={{
              marginTop: '3rem',
              color: 'var(--text-dim)',
              fontWeight: 300,
              lineHeight: 1.9,
            }}
          >
            <p
              style={{
                fontSize: '1.2rem',
                color: 'var(--text)',
                fontFamily: 'var(--font-serif)',
                fontStyle: 'italic',
              }}
            >
              El promedio ponderado de la UNSA junta las notas de todos tus cursos del semestre y usa
              los créditos de cada curso como peso. Elige tu escuela abajo y pon tus notas. Los cursos
              y sus créditos oficiales ya están cargados.
            </p>

            <p style={{ marginTop: '2rem' }}>
              ¿Quieres la nota final de un solo curso, con la continua y los exámenes de cada
              unidad? Usa la <Link to="/herramientas/calculadora-unsa">calculadora de notas UNSA</Link>.
            </p>

            <p style={{ marginTop: '2rem' }}>
              La cifra de créditos que verás en cada página cuenta solo las asignaturas
              obligatorias. Los planes de estudio publican además toda la oferta electiva, de la
              que cada estudiante cursa una parte, así que sumarlo todo daría un número que nadie
              llega a cursar.
            </p>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                marginTop: '4rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '1.25rem',
              }}
            >
              {programs.map((program) => (
                <li
                  key={program.path}
                  style={{ borderTop: '1px solid var(--border)', paddingTop: '0.9rem' }}
                >
                  <Link to={program.path} style={{ fontSize: '0.98rem', fontWeight: 500 }}>
                    {program.name}
                  </Link>
                  <span style={{ display: 'block', fontSize: '0.78rem', opacity: 0.65 }}>
                    {program.requiredCourses} asignaturas · {program.requiredCredits} créditos
                  </span>
                </li>
              ))}
            </ul>

            <section style={{ marginTop: '5rem' }}>
              <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1rem' }}>
                Cómo se calcula el promedio ponderado en la UNSA
              </h2>
              <p>
                Multiplica la nota de cada curso por sus créditos y suma los resultados. Luego divide
                esa suma entre el total de créditos.
              </p>
              <p style={{ marginTop: '1rem', color: 'var(--text)' }}>
                Promedio ponderado = Σ (nota × créditos) ÷ Σ créditos
              </p>
              <table style={{ width: '100%', marginTop: '1.5rem', borderCollapse: 'collapse' }}>
                <caption style={{ textAlign: 'left', marginBottom: '0.75rem' }}>
                  Ejemplo con tres cursos
                </caption>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                    <th scope="col">Curso</th>
                    <th scope="col">Créditos</th>
                    <th scope="col">Nota</th>
                    <th scope="col">Nota × créditos</th>
                  </tr>
                </thead>
                <tbody>
                  {EXAMPLE.map((row) => (
                    <tr key={row.course} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td>{row.course}</td>
                      <td>{row.credits}</td>
                      <td>{row.grade}</td>
                      <td>{row.credits * row.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ marginTop: '1rem' }}>
                Suma {EXAMPLE_POINTS} y divide entre {EXAMPLE_CREDITS} créditos. Tu promedio
                ponderado es {EXAMPLE_AVERAGE}.
              </p>
            </section>

            <section style={{ marginTop: '5rem' }}>
              <h2 style={{ fontSize: '1.6rem', color: 'var(--primary)', marginBottom: '1rem' }}>
                Preguntas frecuentes
              </h2>
              {FAQ.map((item) => (
                <div key={item.question} style={{ marginTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem', color: 'var(--text)', margin: 0 }}>{item.question}</h3>
                  <p style={{ marginTop: '0.5rem' }}>{item.answer}</p>
                </div>
              ))}
            </section>

            <p style={{ marginTop: '3rem' }}>
              ¿Dudas con la nota de un curso? Lee con cuánto se aprueba en la{' '}
              <Link to="/guias/nota-aprobatoria-unsa">guía de la nota aprobatoria UNSA</Link> y qué nota
              reemplaza el <Link to="/guias/examen-sustitutorio-unsa">examen sustitutorio</Link>.
            </p>

            <section style={{ marginTop: '5rem', fontSize: '0.85rem', opacity: 0.75 }}>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--primary)', marginBottom: '1rem' }}>
                Fuente y aviso
              </h2>
              <p>
                Los datos provienen de los planes de estudio oficiales publicados por la
                Universidad Nacional de San Agustín de Arequipa. UniCali es un proyecto
                independiente hecho por un estudiante y <strong>no está afiliado a la UNSA</strong>.
              </p>
            </section>

            <div style={{ marginTop: '4rem' }}>
              <Link to="/herramientas/calculadora-unsa" className="btn-minimal">
                Nota final de un curso
              </Link>
            </div>
          </div>
        </div>
      </article>
    </>
  );
}

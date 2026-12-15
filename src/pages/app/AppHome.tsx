import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import SearchBox from '../../ui/SearchBox';
import RecentMaterials from '../library/RecentMaterials';
import { hasStoredSession } from '../../data/webAuth';
import { cachedModuleOn, RANKING_MODULE } from '../../data/universityModules';
import type { MyPlanProgress } from '../../domain/Session';

/**
 * /inicio — el «Inicio» de la web app (no la página de presentación). Accesos
 * rápidos a los módulos y, con cuenta, tu avance. No se indexa: es una pantalla
 * de la app, como la portada de open.spotify.com.
 */
const MODULES = [
  { href: '/malla', title: 'Mallas', text: 'Tu plan de estudios: qué necesita cada curso y qué desbloquea.' },
  { href: '/biblioteca', title: 'Biblioteca', text: 'Exámenes y apuntes de tu curso, compartidos por estudiantes.' },
  { href: '/muro', title: 'Muro', text: 'Lo que pasa en tu campus, con confesiones anónimas.' },
  { href: '/herramientas/calculadora-unsa', title: 'Calculadora de notas', text: 'El promedio final de tu curso y la nota que te falta para aprobar.' },
  { href: '/calculadora', title: 'Promedio ponderado', text: 'Tu promedio del semestre con los créditos de tu carrera.' },
];

export default function AppHome() {
  const signedIn = hasStoredSession();
  const [plan, setPlan] = useState<MyPlanProgress | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    import('../../data/webAuth')
      .then((m) => m.loadMyPlanProgress())
      .then((p) => alive && setPlan(p))
      .catch(() => {});
    return () => { alive = false; };
  }, [signedIn]);

  const approved = plan ? Object.keys(plan.approved).length : 0;
  // El Ranking es un módulo de cuenta: solo donde la universidad lee notas del portal.
  const [ranking, setRanking] = useState(() => cachedModuleOn(RANKING_MODULE) === true);
  useEffect(() => {
    if (!signedIn) return;
    import('../../data/universityModules').then((m) => m.refreshModules()).then(() => setRanking(cachedModuleOn(RANKING_MODULE) === true)).catch(() => {});
  }, [signedIn]);
  const modules = ranking
    ? [...MODULES.slice(0, 3), { href: '/ranking', title: 'Ranking', text: 'Compara tu promedio con tu promoción, de forma anónima.' }, ...MODULES.slice(3)]
    : MODULES;

  return (
    <article className="app-home">
      <Helmet>
        <title>Inicio | UniCali</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <div className="container app-home__inner">
        <p className="kicker">UniCali</p>
        <h1 className="display app-home__title">¿Qué quieres hacer hoy?</h1>
        <SearchBox variant="hero" />

        {signedIn && plan ? (
          <a className="app-home__plan card card--wine" href={plan.mallaPath ?? '/malla'}>
            <span className="kicker app-home__plan-kicker">Mi malla · plan {plan.planYear}</span>
            <span className="display app-home__plan-num">{approved}</span>
            <span>cursos aprobados según tu récord. Toca para ver qué te falta.</span>
          </a>
        ) : !signedIn ? (
          <a className="app-home__plan card card--glass" href="/ingresar?next=/inicio">
            <span className="kicker">Tu cuenta</span>
            <span className="app-home__plan-title">Entra o crea tu cuenta</span>
            <span className="page-lead">Verás tu malla con tus cursos aprobados, tu biblioteca y el muro completo.</span>
          </a>
        ) : null}

        <ul className="app-home__grid">
          {modules.map((m) => (
            <li key={m.href}>
              <a className="link-card app-home__card" href={m.href}>
                <span className="link-card__label">{m.title}</span>
                <span className="link-card__meta">{m.text}</span>
              </a>
            </li>
          ))}
        </ul>

        <RecentMaterials title="Seguir donde lo dejaste" limit={4} />
      </div>
    </article>
  );
}

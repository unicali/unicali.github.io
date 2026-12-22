// Páginas prerenderizadas (src/data/routes.json). main.tsx carga el chunk de la
// página actual antes de montar React para que no salte al cargar (ver preloadable).
import { preloadable } from './preloadable';

export const Home = preloadable(() => import('../pages/Home'));
export const GradeCalculator = preloadable(() => import('../pages/tools/GradeCalculator'));
export const CalculatorHub = preloadable(() => import('../pages/tools/CalculatorHub'));
export const Download = preloadable(() => import('../pages/Download'));
export const GuideTIF = preloadable(() => import('../pages/guides/GuideTIF'));
export const GuideRSU = preloadable(() => import('../pages/guides/GuideRSU'));
export const GuidePassingGrade = preloadable(() => import('../pages/guides/GuidePassingGrade'));
export const GuideMakeupExam = preloadable(() => import('../pages/guides/GuideMakeupExam'));
export const GuideStudentApp = preloadable(() => import('../pages/guides/GuideStudentApp'));
export const Versions = preloadable(() => import('../pages/Versions'));
export const Reviews = preloadable(() => import('../pages/Reviews'));
export const AboutUs = preloadable(() => import('../pages/AboutUs'));
export const Developers = preloadable(() => import('../pages/Developers'));
export const AboutGabriel = preloadable(() => import('../pages/AboutGabriel'));
export const Privacy = preloadable(() => import('../pages/Privacy'));
export const Terms = preloadable(() => import('../pages/Terms'));
export const DeleteAccount = preloadable(() => import('../pages/DeleteAccount'));
export const NotFound = preloadable(() => import('../pages/NotFound'));

const PRERENDERED: Record<string, { preload: () => Promise<void> }> = {
  '/': Home,
  '/herramientas/calculadora-unsa': GradeCalculator,
  '/calculadora': CalculatorHub,
  '/descargar': Download,
  '/guias/que-es-un-tif-unsa': GuideTIF,
  '/guias/que-es-rsu-unsa': GuideRSU,
  '/guias/nota-aprobatoria-unsa': GuidePassingGrade,
  '/guias/examen-sustitutorio-unsa': GuideMakeupExam,
  '/app-para-estudiantes-unsa': GuideStudentApp,
  '/versiones': Versions,
  '/reseñas': Reviews,
  '/nosotros': AboutUs,
  '/equipo': Developers,
  '/sobre-mi': AboutGabriel,
  '/privacidad': Privacy,
  '/terminos': Terms,
  '/eliminar-cuenta': DeleteAccount,
  '/404': NotFound,
};

export function preloadRoute(pathname: string): Promise<void> {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // Ruta mal codificada: se usa tal cual.
  }
  const page = PRERENDERED[path.replace(/\/+$/, '') || '/'];
  return page ? page.preload() : Promise.resolve();
}

import type {
  PublicCurriculumCourse,
  PublicCurriculumPlan,
  PublicCurriculumProgramRow,
  PublicCurriculumUniversityRow,
} from '../domain/Curriculum.js';
import { displayCourseName, truncate } from '../lib/libraryText.js';
import { universityLogoPath } from '../data/universityLogos.js';
import { universitySearchName } from '../data/universityNames.js';
import calculatorIndex from '../data/programs.json' with { type: 'json' };
import { areaFor, type AreaId } from '../lib/icons.js';
import { documentalPlanMeta, documentalPlanFaq, documentalPlanRevised, documentalPlanImage, type DocumentalPlan } from '../lib/documentalCurriculum.js';
import { mallaImagePath, mallaImageLd, measureMallaImage, type MallaImageInput, type MallaImageRef } from '../lib/mallaImage.js';

/**
 * Vista de /malla — lógica PURA, sin red ni DOM.
 *
 * La usan api/malla.ts (HTML del servidor) y MallaPage.tsx (React). Que sea la
 * MISMA función es lo que garantiza la regla 3 de docs/seo-programatico.md: todo
 * lo relevante para SEO existe igual en el HTML del servidor y en el árbol de
 * React, porque `createRoot` vacía #root y Googlebot renderiza JavaScript.
 *
 * El resultado es serializable (viaja incrustado como JSON en la página).
 */

export const SITE_URL = 'https://www.unicali.app';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.mantra.unsap';

export interface MallaCrumb { name: string; path: string }

export interface MallaHead {
  title: string;
  description: string;
  /** Solo `index, follow` o `noindex, follow`. Las versiones casi iguales al vigente
   *  NO llevan noindex: llevan canonical al vigente (no mezclar señales). */
  robots: string;
  canonical: string;
}

export interface MallaCourseView {
  code: string;
  name: string;
  credits: number | null;
  isElective: boolean;
  /** Códigos que este curso exige. */
  prereqs: string[];
  /** Códigos que este curso desbloquea (inverso de prereqs, dentro del plan). */
  unlocks: string[];
  requiredCreditsPrereq: number | null;
  hours: string | null;
  libraryPath: string | null;
  materialCount: number;
}

export interface MallaTermView {
  key: string;
  label: string;
  sublabel: string;
  credits: number;
  courses: MallaCourseView[];
}

export interface MallaFaq { q: string; a: string }

export interface MallaPlanView {
  kind: 'plan';
  head: MallaHead;
  breadcrumbs: MallaCrumb[];
  /** H1 con la carrera y la universidad («… en la UNSA Arequipa»). */
  heading: string;
  university: { slug: string; shortName: string; name: string; passingGrade: number; logo: string | null };
  program: { slug: string; name: string; faculty: string | null };
  plan: {
    year: number;
    isCurrent: boolean;
    requiredCredits: number;
    electiveCredits: number | null;
    durationYears: number | null;
    sourceUrl: string;
    sourceFetchedAt: string | null;
  };
  stats: { courses: number; required: number; electives: number; prerequisites: number; terms: number };
  terms: MallaTermView[];
  versions: { year: number; isCurrent: boolean; path: string }[];
  currentPath: string;
  faq: MallaFaq[];
  /** Solo si la carrera tiene materiales: enlazar a un hub vacío es enlazar a un 404. */
  libraryPath: string | null;
  /** Calculadora de la misma carrera, solo si está publicada (src/data/programs.json). */
  calculatorPath: string | null;
  /** Otras carreras de la misma universidad (misma facultad primero): enlazado lateral. */
  related: { path: string; label: string }[];
  /** Imagen de la malla por semestres (Google Imágenes). Opcional: el CDN puede
   *  servir HTML cacheado de antes de que existiera. */
  image?: MallaImageRef;
  jsonLd: unknown;
}

export interface MallaListView {
  kind: 'index' | 'university';
  head: MallaHead;
  breadcrumbs: MallaCrumb[];
  heading: string;
  intro: string;
  /** Logo de la universidad (solo en el nivel universidad). */
  logo?: string | null;
  groups: { title: string; items: { path: string; label: string; meta: string; logo?: string | null; icon?: AreaId }[] }[];
  jsonLd: unknown;
}

export interface MallaNotFoundView {
  kind: 'not_found';
  head: MallaHead;
  breadcrumbs: MallaCrumb[];
}

export interface DocumentEdition {
  university_slug: string;
  program_slug: string;
  program_name: string;
  plan_year: number;
  period: string;
  updated_at: string;
}

export interface MallaDocumentView {
  kind: 'document';
  head: MallaHead;
  breadcrumbs: MallaCrumb[];
  jsonLd: unknown;
  university: {slug: string; name: string; short?: string};
  plan: DocumentalPlan;
}

export type MallaPageData = MallaPlanView | MallaDocumentView | MallaListView | MallaNotFoundView;

const documentUniversities: Record<string, [string, string]> = {
  ucsp: ['Universidad Católica San Pablo', 'UCSP'],
  ulima: ['Universidad de Lima', 'ULima'],
  usmp: ['Universidad de San Martín de Porres', 'USMP'],
  ulasalle: ['Universidad La Salle', 'La Salle'],
};

export function buildDocumentView(slug: string, plan: DocumentalPlan): MallaDocumentView {
  const [name, short] = documentUniversities[slug];
  const university = { slug, name, short };
  const meta = documentalPlanMeta(university, plan);
  const breadcrumbs = [{name:'Mallas curriculares',path:mallaPath()}, {name:university.name,path:mallaPath(slug)},
    {name:plan.name,path:meta.path}];
  const faq = documentalPlanFaq(university, plan);
  const revised = documentalPlanRevised(plan);
  const image = documentalPlanImage(university, plan).ref;
  const graph: unknown[] = [breadcrumbLd(breadcrumbs), mallaImageLd(image, SITE_URL, meta.title)];
  if (faq.length) graph.push({'@type':'FAQPage', mainEntity:faq.map(item => ({'@type':'Question', name:item.question,
    acceptedAnswer:{'@type':'Answer', text:item.answer}}))});
  if (revised) graph.push({'@type':'WebPage', url:SITE_URL+meta.path, name:meta.title, dateModified:revised,
    primaryImageOfPage:{'@id':SITE_URL+image.path}});
  return {kind:'document', university, plan, breadcrumbs, head:{title:meta.title, description:meta.description,
    canonical:SITE_URL+meta.path, robots:'index, follow'}, jsonLd:{'@context':'https://schema.org', '@graph':graph}};
}

export function addDocumentUniversities(view: MallaListView, editions: DocumentEdition[]) {
  const items = view.groups[0].items;
  for (const slug of new Set(editions.map(row => row.university_slug))) {
    const docs = editions.filter(row => row.university_slug === slug);
    const existing = items.find(item => item.path === mallaPath(slug));
    if (existing) {
      existing.meta += ` · ${docs.length} ediciones documentadas`;
      continue;
    }
    const [name, short] = documentUniversities[slug];
    items.push({path:mallaPath(slug), label:name, logo:universityLogoPath(slug),
      meta:`${short} · ${new Set(docs.map(r => r.program_slug)).size} carreras`});
  }
  items.sort((a,b) => a.label.localeCompare(b.label,'es'));
  return view;
}

export function withDocumentEditions(slug: string, view: MallaListView | null, editions: DocumentEdition[]) {
  if (!editions.length) return view;
  const [name, short] = documentUniversities[slug];
  const path = mallaPath(slug);
  const title = `Mallas curriculares de la ${name}`;
  const intro = 'Consulta los cursos, los créditos y los requisitos de cada edición del plan de estudios.';
  const breadcrumbs = [{name:'Inicio',path:'/'},{name:'Mallas',path:'/malla'},{name:short,path}];
  const result: MallaListView = view ?? { kind:'university', heading:title, intro, logo:universityLogoPath(slug), breadcrumbs,
    head:{title:title+' | UniCali',description:intro,canonical:SITE_URL+path,robots:'index, follow'}, groups:[],
    jsonLd:{'@context':'https://schema.org',...breadcrumbLd(breadcrumbs)} };
  result.intro = intro;
  result.groups.push({title:'Planes por edición',items:editions.map(r => ({path:mallaPath(slug,r.program_slug,r.plan_year),
    label:r.program_name,meta:'Plan '+r.period, icon:areaFor(r.program_name)}))});
  return result;
}

/* ── Rutas ───────────────────────────────────────────────────────────────── */
export const mallaPath = (uni?: string, program?: string, planYear?: number | null) =>
  ['/malla', uni, program, planYear ? `plan-${planYear}` : null].filter(Boolean).join('/');

/**
 * Calculadora por carrera publicada para esta malla, o null. Las calculadoras
 * existen solo para la UNSA y usan el mismo slug de programa que la app (igual
 * que el enlace a la Biblioteca en api/seo.ts). programs.json es la lista de las
 * publicadas: un enlace a una calculadora que no existe sería un 404.
 */
const PUBLISHED_CALCULATORS = new Set(
  (calculatorIndex as { programs: { path: string }[] }).programs.map((p) => p.path),
);
export function calculatorPathFor(universitySlug: string, programSlug: string): string | null {
  if (universitySlug !== 'unsa') return null;
  const path = `/calculadora/${programSlug}`;
  return PUBLISHED_CALCULATORS.has(path) ? path : null;
}

/**
 * Primer título que cabe en lo que muestra Google (~65 caracteres). Se sacrifica
 * en orden lo que menos se busca: la marca, el año y por último «curricular».
 */
export function fitTitle(candidates: string[], max = 65): string {
  return candidates.find((t) => t.length <= max) ?? truncate(candidates[candidates.length - 1], max);
}

/* ── Utilidades ──────────────────────────────────────────────────────────── */
const ORDINAL_YEAR = ['', '1.er', '2.º', '3.er', '4.º', '5.º', '6.º', '7.º'];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];

const yearLabel = (y: number) => `${ORDINAL_YEAR[y] ?? `${y}.º`} año`;
const num = (n: number | null | undefined) => (n == null ? 0 : Number(n));
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function breadcrumbLd(crumbs: MallaCrumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: SITE_URL + c.path,
    })),
  };
}

function hoursLabel(c: PublicCurriculumCourse): string | null {
  const parts = [
    c.hours_theory ? `${fmt(num(c.hours_theory))} T` : null,
    c.hours_practice ? `${fmt(num(c.hours_practice))} P` : null,
    c.hours_lab ? `${fmt(num(c.hours_lab))} L` : null,
  ].filter(Boolean);
  return parts.length ? `${parts.join(' · ')} h` : null;
}

/* ── Malla de un plan ────────────────────────────────────────────────────── */
export function buildPlanView(data: PublicCurriculumPlan, siblings: PublicCurriculumProgramRow[] = []): MallaPlanView {
  const { university: u, program: p, plan } = data;
  const programName = displayCourseName(p.name);
  const uni = u.short_name;
  const searchName = universitySearchName(u.slug, uni);
  const path = mallaPath(u.slug, p.slug, plan.is_current ? null : plan.year);
  const currentPath = mallaPath(u.slug, p.slug);

  // Inverso de prerrequisitos: qué abre cada curso. Es lo que más pregunta un
  // estudiante al decidir qué no puede jalar.
  const unlocks = new Map<string, string[]>();
  for (const c of data.courses) {
    for (const r of c.prereqs) unlocks.set(r, [...(unlocks.get(r) ?? []), c.code]);
  }

  // Agrupación: semestre global (año, semestre) o "anuales" del año (term 0).
  const groups = new Map<string, MallaTermView>();
  let semesterIndex = 0;
  const sorted = [...data.courses].sort(
    (a, b) => num(a.year) - num(b.year) || num(a.term) - num(b.term),
  );
  for (const c of sorted) {
    const year = num(c.year);
    const annual = c.is_annual || num(c.term) === 0;
    const key = annual ? `y${year}-anual` : `y${year}-s${num(c.term)}`;
    if (!groups.has(key)) {
      if (!annual) semesterIndex += 1;
      groups.set(key, {
        key,
        label: annual ? 'Asignaturas anuales' : `Semestre ${ROMAN[semesterIndex] ?? semesterIndex}`,
        sublabel: year ? yearLabel(year) : 'Sin ubicación en el plan',
        credits: 0,
        courses: [],
      });
    }
    const g = groups.get(key)!;
    if (!c.is_elective) g.credits += num(c.credits);
    g.courses.push({
      code: c.code,
      name: displayCourseName(c.name),
      credits: c.credits == null ? null : Number(c.credits),
      isElective: c.is_elective,
      prereqs: c.prereqs ?? [],
      unlocks: unlocks.get(c.code) ?? [],
      requiredCreditsPrereq: c.required_credits_prereq == null ? null : Number(c.required_credits_prereq),
      hours: hoursLabel(c),
      libraryPath: c.material_count > 0 && c.library_slug
        ? `/biblioteca/${u.slug}/${p.slug}/${c.library_slug}` : null,
      materialCount: Number(c.material_count) || 0,
    });
  }
  const terms = [...groups.values()];

  const electives = data.courses.filter((c) => c.is_elective).length;
  const required = data.courses.length - electives;
  const prerequisites = data.courses.reduce((n, c) => n + (c.prereqs?.length ?? 0), 0);
  const requiredCredits = num(plan.required_credits);
  const years = plan.duration_years ?? Math.max(...data.courses.map((c) => num(c.year)), 0);
  const semesters = terms.filter((t) => !t.key.endsWith('anual')).length;

  // El curso que más abre: dato propio de cada malla (no plantilla vacía).
  const keystone = [...data.courses]
    .map((c) => ({ c, n: unlocks.get(c.code)?.length ?? 0 }))
    .sort((a, b) => b.n - a.n)[0];

  const versionLabel = plan.is_current ? `${plan.year}` : `plan ${plan.year}`;
  // «UNSA Arequipa» y no «UNSA» sola: la sigla también es de Salta (UNSa) y
  // compite con la UNSAAC de Cusco en Google (ver src/data/universityNames.ts).
  const title = fitTitle([
    `Malla curricular de ${programName} ${searchName} ${plan.year} | UniCali`,
    `Malla curricular de ${programName} ${searchName} ${plan.year}`,
    `Malla curricular de ${programName} ${searchName}`,
    `Malla de ${programName} ${searchName}`,
  ]);
  // Sin dos puntos (docs/guia-contenido-seo.md, regla 12).
  // Beneficio antes que descripción (guía, regla 1): lo que el PDF oficial no da.
  const span = years ? `${years} años` : `${semesters} semestres`;
  const description = fitTitle([
    `Malla interactiva ${versionLabel} de ${programName} en la ${searchName}. Mira sus ${required} cursos ` +
      `en ${span}, ${fmt(requiredCredits)} créditos y qué cursos abre cada uno, según el plan oficial.`,
    `Malla interactiva ${versionLabel} de ${programName} en la ${searchName}. Mira sus ${required} cursos ` +
      `en ${span}, ${fmt(requiredCredits)} créditos y qué cursos abre cada uno.`,
    `Malla interactiva ${versionLabel} de ${programName} en la ${searchName}. Sus ${required} cursos, ` +
      `${fmt(requiredCredits)} créditos y qué cursos abre cada uno.`,
  ], 158);

  const crumbs: MallaCrumb[] = [
    { name: 'Inicio', path: '/' },
    { name: 'Mallas', path: '/malla' },
    { name: uni, path: mallaPath(u.slug) },
    { name: programName, path: currentPath },
    ...(plan.is_current ? [] : [{ name: `Plan ${plan.year}`, path }]),
  ];

  const faq: MallaFaq[] = [
    {
      q: `¿Cuántos créditos tiene ${programName} en la ${uni}?`,
      a: `El plan ${plan.year} exige ${fmt(requiredCredits)} créditos en asignaturas obligatorias` +
        (electives ? `, además de las electivas que elijas de una oferta de ${electives} cursos.` : '.') +
        ' Es la cifra del recorrido real: el plan publica también toda la oferta electiva, que nadie cursa entera.',
    },
    {
      q: `¿Cuánto dura ${programName} en la ${uni}?`,
      a: years
        ? `${years} años${semesters ? `, organizados en ${semesters} semestres` : ''}, según el plan ${plan.year}.`
        : `${semesters} semestres según el plan ${plan.year}.`,
    },
  ];
  if (keystone && keystone.n > 0) {
    faq.push({
      q: '¿Qué curso conviene no jalar?',
      a: `${displayCourseName(keystone.c.name)} es requisito directo de ${keystone.n} ` +
        `${keystone.n === 1 ? 'curso' : 'cursos'}: jalarlo retrasa más asignaturas que cualquier otro del plan.`,
    });
  }
  faq.push({
    q: `¿Con qué nota se aprueba en la ${uni}?`,
    a: `Con ${fmt(num(u.passing_grade))} sobre ${fmt(num(u.grading_max))}.`,
  });

  const canonical = SITE_URL + (plan.indexable ? path : currentPath);

  const view: MallaPlanView = {
    kind: 'plan',
    head: { title, description, robots: 'index, follow', canonical },
    breadcrumbs: crumbs,
    heading: `Malla curricular de ${programName} en la ${searchName}`,
    university: { slug: u.slug, shortName: uni, name: u.name, passingGrade: num(u.passing_grade), logo: universityLogoPath(u.slug) },
    program: { slug: p.slug, name: programName, faculty: p.faculty ? displayCourseName(p.faculty) : null },
    plan: {
      year: plan.year,
      isCurrent: plan.is_current,
      requiredCredits,
      electiveCredits: plan.elective_credits == null ? null : Number(plan.elective_credits),
      durationYears: plan.duration_years,
      sourceUrl: plan.source_url,
      sourceFetchedAt: plan.source_fetched_at,
    },
    stats: { courses: data.courses.length, required, electives, prerequisites, terms: semesters },
    terms,
    versions: data.versions.map((v) => ({
      year: v.year, isCurrent: v.is_current, path: mallaPath(u.slug, p.slug, v.is_current ? null : v.year),
    })),
    currentPath,
    faq,
    libraryPath: data.courses.some((c) => Number(c.material_count) > 0) ? `/biblioteca/${u.slug}/${p.slug}` : null,
    calculatorPath: calculatorPathFor(u.slug, p.slug),
    related: siblings
      .filter((s) => s.program_slug !== p.slug)
      .sort((a, b) => Number(b.faculty_name === p.faculty) - Number(a.faculty_name === p.faculty))
      .slice(0, 12)
      .map((s) => ({ path: mallaPath(s.university_slug, s.program_slug), label: displayCourseName(s.program_name) })),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'EducationalOccupationalProgram',
          name: programName,
          url: canonical,
          inLanguage: 'es-PE',
          educationalProgramMode: 'onsite',
          numberOfCredits: requiredCredits,
          ...(years ? { timeToComplete: `P${years}Y` } : {}),
          provider: {
            '@type': 'CollegeOrUniversity', name: u.name,
            alternateName: searchName === uni ? uni : [uni, searchName],
          },
          hasCourse: data.courses
            .filter((c) => !c.is_elective)
            .map((c) => ({
              '@type': 'Course',
              name: displayCourseName(c.name),
              courseCode: c.code,
              ...(c.credits != null ? { numberOfCredits: Number(c.credits) } : {}),
              provider: { '@type': 'CollegeOrUniversity', name: u.name },
            })),
        },
        breadcrumbLd(crumbs),
      ],
    },
  };

  // Imagen de la malla: misma ruta que sirve api/_lib/mallaImageResponse.ts.
  const imagePath = mallaImagePath(u.slug, p.slug, plan.year, !plan.is_current);
  const { width, height } = measureMallaImage(mallaPlanImageInput(view));
  view.image = {
    path: imagePath,
    alt: `Malla curricular de ${programName} de la ${searchName}, plan ${plan.year}, con los cursos obligatorios de cada semestre`,
    width,
    height,
  };
  const graph = (view.jsonLd as { '@graph': Record<string, unknown>[] })['@graph'];
  graph[0].image = SITE_URL + imagePath;
  graph.push(mallaImageLd(view.image, SITE_URL, view.heading));
  return view;
}

/**
 * Lo que dibuja la imagen de un plan: los cursos obligatorios por semestre. Las
 * electivas ofertadas no caben (hay planes con decenas) y se avisan al pie.
 */
export function mallaPlanImageInput(v: MallaPlanView): MallaImageInput {
  const columns = v.terms
    .map((t) => ({
      label: t.label,
      sublabel: `${t.sublabel} · ${fmt(t.credits)} cr.`,
      courses: t.courses.filter((c) => !c.isElective).map((c) => ({ code: c.code, name: c.name, credits: c.credits })),
    }))
    .filter((c) => c.courses.length > 0);
  const parts = [
    `${fmt(v.plan.requiredCredits)} créditos obligatorios`,
    `${v.stats.required} cursos obligatorios`,
  ];
  if (v.stats.terms) parts.push(`${v.stats.terms} semestres`);
  return {
    kicker: `${universitySearchName(v.university.slug, v.university.shortName)} · Plan ${v.plan.year}${v.plan.isCurrent ? ' vigente' : ''}`,
    title: `Malla curricular de ${v.program.name}`,
    subtitle: parts.join(' · '),
    columns,
    note: v.stats.electives
      ? `No incluye las ${v.stats.electives} electivas ofertadas`
      : null,
  };
}

/* ── Universidad: carreras por facultad ──────────────────────────────────── */
export function buildUniversityView(rows: PublicCurriculumProgramRow[]): MallaListView | null {
  if (!rows.length) return null;
  const { university_slug: slug, university_short_name: uni, university_name: name } = rows[0];
  const searchName = universitySearchName(slug, uni);
  const path = mallaPath(slug);
  const byFaculty = new Map<string, PublicCurriculumProgramRow[]>();
  for (const r of rows) {
    const f = r.faculty_name ? displayCourseName(r.faculty_name) : 'Otras carreras';
    byFaculty.set(f, [...(byFaculty.get(f) ?? []), r]);
  }
  const crumbs: MallaCrumb[] = [
    { name: 'Inicio', path: '/' }, { name: 'Mallas', path: '/malla' }, { name: uni, path },
  ];
  return {
    kind: 'university',
    head: {
      title: fitTitle([
        `Mallas curriculares de la ${searchName} por carrera | UniCali`,
        `Mallas curriculares de la ${searchName} | UniCali`,
        `Mallas curriculares de la ${searchName}`,
      ]),
      description: truncate(
        `Mallas curriculares oficiales de ${rows.length} carreras de la ${name}. Revisa los cursos por ` +
          'semestre, los créditos y los prerrequisitos de cada plan de estudios.',
        158,
      ),
      robots: 'index, follow',
      canonical: SITE_URL + path,
    },
    breadcrumbs: crumbs,
    heading: `Mallas curriculares de la ${searchName}`,
    logo: universityLogoPath(slug),
    intro: `${rows.length} carreras de la ${name}, con sus cursos por semestre, créditos y prerrequisitos tomados del plan de estudios oficial.`,
    groups: [...byFaculty.entries()].map(([title, items]) => ({
      title,
      items: items.map((r) => ({
        path: mallaPath(slug, r.program_slug),
        label: displayCourseName(r.program_name),
        meta: `Plan ${r.plan_year} · ${fmt(num(r.required_credits))} créditos · ${r.course_count} cursos`,
        icon: areaFor(r.program_name),
      })),
    })),
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: `Mallas curriculares de la ${searchName}`, url: SITE_URL + path, inLanguage: 'es-PE',
          about: { '@type': 'CollegeOrUniversity', name } },
        breadcrumbLd(crumbs),
      ],
    },
  };
}

/* ── Índice: universidades ───────────────────────────────────────────────── */
export function buildIndexView(rows: PublicCurriculumUniversityRow[]): MallaListView {
  const crumbs: MallaCrumb[] = [{ name: 'Inicio', path: '/' }, { name: 'Mallas', path: '/malla' }];
  return {
    kind: 'index',
    head: {
      title: 'Mallas curriculares de universidades del Perú | UniCali',
      description: 'Mallas curriculares oficiales por universidad y carrera. Revisa los cursos por semestre, los créditos y los prerrequisitos de cada plan de estudios.',
      robots: 'index, follow',
      canonical: `${SITE_URL}/malla`,
    },
    breadcrumbs: crumbs,
    heading: 'Mallas curriculares',
    intro: 'Elige tu universidad y encuentra la malla de tu carrera, con los prerrequisitos de cada curso.',
    groups: [{
      title: 'Universidades',
      items: rows.map((r) => ({
        path: mallaPath(r.university_slug),
        label: r.university_name,
        meta: `${r.university_short_name} · ${r.program_count} carreras`,
        logo: universityLogoPath(r.university_slug),
      })),
    }],
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: 'Mallas curriculares', url: `${SITE_URL}/malla`, inLanguage: 'es-PE' },
        breadcrumbLd(crumbs),
      ],
    },
  };
}

export function buildNotFoundView(): MallaNotFoundView {
  return {
    kind: 'not_found',
    head: {
      title: 'Malla no encontrada | UniCali',
      description: 'Esta malla curricular no existe o todavía no está publicada.',
      robots: 'noindex, follow',
      canonical: `${SITE_URL}/malla`,
    },
    breadcrumbs: [{ name: 'Inicio', path: '/' }, { name: 'Mallas', path: '/malla' }],
  };
}

/** Lee la vista que incrustó api/malla.ts. */
export function readEmbeddedMalla(): MallaPageData | null {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('__MALLA_DATA__');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as MallaPageData;
  } catch {
    return null;
  }
}

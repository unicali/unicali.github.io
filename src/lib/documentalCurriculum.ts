import { escapeHtml as e } from './libraryText.js';
import { universityLogoPath } from '../data/universityLogos.js';

export interface DocumentalCourse {
  cycle: number | null;
  code: string | null;
  name: string;
  credits: number | null;
  requirement: string | null;
  category: string;
  group?: string | null;
}

export interface DocumentalPlan {
  slug: string;
  name: string;
  year: number | string;
  period: string | null;
  source: string;
  archive?: string | null;
  required: number | null;
  elective: number | null;
  notes: string[];
  courses: DocumentalCourse[];
}

interface University {
  slug: string;
  name: string;
  /** Sigla con la que se la busca (ULima, UCSP…). Sin ella se usa el nombre. */
  short?: string;
}

export function documentalPlanPath(universitySlug: string, programSlug: string, year: number | string) {
  return `/malla/${encodeURIComponent(universitySlug)}/${encodeURIComponent(programSlug)}/plan-${encodeURIComponent(String(year))}`;
}

export function documentalPlanMeta(university: University, plan: DocumentalPlan) {
  const edition = plan.period || String(plan.year);
  const short = university.short || university.name;
  // La gente busca «malla <carrera> <sigla> <año>»: la sigla y el año van en el título si caben.
  // En Google compite con el PDF oficial: «por ciclos» dice qué se gana al entrar aquí.
  const candidates = [
    `Malla curricular de ${plan.name} ${short} ${edition} por ciclos`,
    `Malla curricular de ${plan.name} ${short} ${edition} | UniCali`,
    `Malla de ${plan.name} ${short} ${edition} | UniCali`,
    `Malla de ${plan.name} ${short} | UniCali`,
  ];
  const title = candidates.find((t) => t.length <= 65) ?? candidates[candidates.length - 1];
  const where = short === university.name ? `la ${university.name}` : `la ${university.name} (${short})`;
  const required = plan.courses.filter((c) => c.category === 'Obligatorio').length;
  const hasRequirements = plan.courses.some((c) => c.requirement);
  const inShort = /^la /i.test(short) ? short : `la ${short}`;
  const extra = hasRequirements ? 'con créditos y requisitos' : 'con sus créditos';
  const fallback = `Plan de estudios ${edition} de ${plan.name} en ${where}, con los cursos de cada ciclo y sus créditos.`;
  const options = required
    ? [
        `Los ${required} cursos obligatorios de ${plan.name} en ${inShort}, plan ${edition}, por ciclo y ${extra}. Más fácil de leer que el PDF oficial.`,
        `Los ${required} cursos obligatorios de ${plan.name} en ${inShort}, plan ${edition}, por ciclo y ${extra}.`,
        fallback,
      ]
    : [fallback];
  const description = options.find((d) => d.length <= 160) ?? options[options.length - 1];
  return {
    path: documentalPlanPath(university.slug, plan.slug, plan.year),
    title,
    description,
  };
}

function sourceLink(raw: string | null | undefined, label: string, allowRelative = false) {
  if (!raw || raw !== raw.trim() || raw.includes('\\')) return '';
  for (const char of raw) {
    const code = char.charCodeAt(0);
    if (code < 32 || code === 127) return '';
  }
  try {
    const local = allowRelative && raw.startsWith('/') && !raw.startsWith('//');
    const url = local ? new URL(raw, 'https://unicali.invalid') : new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return `<a href="${e(local ? url.pathname + url.search + url.hash : url.href)}">${label}</a>`;
  } catch {
    return '';
  }
}

const categoryLabels = new Map([
  ['obligatorio', 'Obligatorio'], ['obligatoria', 'Obligatorio'], ['required', 'Obligatorio'],
  ['mandatory', 'Obligatorio'], ['elective', 'Electivo'], ['electivo', 'Electivo'],
  ['electiva', 'Electivo'], ['opcional', 'Electivo'], ['alternative', 'Alternativa'],
  ['alternativa', 'Alternativa'], ['elective slot', 'Espacio electivo'], ['slot', 'Espacio electivo'],
  ['espacio electivo', 'Espacio electivo'], ['seminario electivo', 'Seminario electivo'],
]);
const numbers = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 });

function renderCourse(course: DocumentalCourse) {
  const category = categoryLabels.get(course.category.trim().toLowerCase().replace(/[-_]/g, ' '));
  const credits = Number.isFinite(course.credits)
    ? `${numbers.format(course.credits!)} ${course.credits === 1 ? 'crédito' : 'créditos'}` : '';
  const details = [credits, category, course.group].filter(Boolean).join(' · ');
  const requirement = course.requirement?.trim();
  return `<li class="malla-course">` +
    (course.code ? `<span class="malla-course__code mono">${e(course.code)}</span>` : '') +
    `<h3 class="malla-course__name">${e(course.name)}</h3>` +
    (details ? `<p class="malla-course__meta">${e(details)}</p>` : '') +
    (requirement && !/^[-–—\s]+$/.test(requirement)
      ? `<p class="malla-course__req"><strong>Prerrequisito</strong> ${e(requirement)}</p>` : '') +
    '</li>';
}

/** El servidor y el navegador producen el mismo artículo. Los datos entran como texto. */
export function renderDocumentalPlan(university: University, plan: DocumentalPlan) {
  const groups = new Map<number | null, DocumentalCourse[]>();
  for (const course of plan.courses) {
    const group = groups.get(course.cycle);
    if (group) group.push(course);
    else groups.set(course.cycle, [course]);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity));
  const section = (cycle: number | null) => cycle === null ? 'Cursos sin ciclo asignado' : `Ciclo ${cycle}`;
  const anchor = (cycle: number | null) => cycle === null ? 'sin-ciclo' : `ciclo-${cycle}`;
  const stats = [[plan.required, 'Créditos obligatorios'], [plan.elective, 'Créditos electivos']] as const;
  const statHtml = stats.filter(([n]) => Number.isFinite(n)).map(([n, label]) =>
    `<div class="malla-stat"><dt>${label}</dt><dd class="display">${numbers.format(n!)}</dd></div>`).join('');
  const source = sourceLink(plan.source, 'Plan de estudios oficial');
  const archive = sourceLink(plan.archive, 'Copia del documento', true);
  const edition = e(plan.period || String(plan.year));
  const logo = universityLogoPath(university.slug);
  return `<article class="section-hero malla malla-doc"><div class="container">` +
    `<nav class="crumbs" aria-label="Migas de pan"><a href="/malla">Mallas curriculares</a> <span aria-hidden="true">/</span> ` +
    `<a href="/malla/${e(encodeURIComponent(university.slug))}">${e(university.name)}</a> <span aria-hidden="true">/</span> ` +
    `<span aria-current="page">${e(plan.name)} · ${edition}</span></nav>` +
    `<p class="kicker kicker--logo">${logo ? `<img class="uni-logo uni-logo--s" src="${e(logo)}" width="22" height="22" alt="">` : ''}${e(university.name)} · Plan ${edition}</p>` +
    `<h1 class="display malla__title">Malla curricular de ${e(plan.name)} en la ${e(university.name)}</h1>` +
    `<p class="malla__lead">Consulta los cursos del plan ${edition}. Para confirmar qué plan te corresponde, revisa tu matrícula.</p>` +
    (statHtml ? `<dl class="malla-stats">${statHtml}</dl>` : '') +
    (plan.notes.length ? `<section class="malla-doc__notes"><h2>Sobre este plan</h2><ul>${plan.notes.map(note => `<li>${e(note)}</li>`).join('')}</ul></section>` : '') +
    (source || archive ? `<p class="malla-doc__sources">${[source, archive].filter(Boolean).join(' · ')}</p>` : '') +
    `<nav class="malla-doc__jump" aria-label="Ir a un ciclo">${ordered.map(([cycle]) =>
      `<a class="chip chip--s" href="#${e(anchor(cycle))}">${e(section(cycle))}</a>`).join('')}</nav>` +
    ordered.map(([cycle, courses]) => `<section class="malla-term" aria-labelledby="${e(anchor(cycle))}">` +
      `<header class="malla-term__head"><h2 id="${e(anchor(cycle))}">${e(section(cycle))}</h2></header>` +
      `<ul class="malla-term__list">${courses.map(renderCourse).join('')}</ul></section>`).join('') +
    '</div></article>';
}

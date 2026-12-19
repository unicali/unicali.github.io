import { escapeHtml as e } from './libraryText.js';
import { universityLogoPath } from '../data/universityLogos.js';
import { mallaFigureHtml, mallaImagePath, measureMallaImage, type MallaImageInput, type MallaImageRef } from './mallaImage.js';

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
  /** Última carga de estos datos (curriculum_web_documents.updated_at). */
  updatedAt?: string | null;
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

function joinNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

function isRequired(course: DocumentalCourse) {
  return categoryLabels.get(course.category.trim().toLowerCase().replace(/[-_]/g, ' ')) === 'Obligatorio';
}

/**
 * Las cifras que la gente pregunta en Google (cuántos ciclos, cuántos créditos):
 * el resumen de IA de Google las da arriba del todo, así que la página las dice
 * en la primera frase y en las preguntas frecuentes. Todo sale del documento.
 */
export function documentalPlanFacts(plan: DocumentalPlan) {
  const cycles = new Set(plan.courses.map((c) => c.cycle).filter((c): c is number => Number.isFinite(c))).size;
  const required = Number.isFinite(plan.required) ? plan.required! : null;
  const elective = Number.isFinite(plan.elective) ? plan.elective! : null;
  const total = required !== null || elective !== null ? (required ?? 0) + (elective ?? 0) : null;
  const requiredCourses = plan.courses.filter(isRequired).length;
  const firstCycle = plan.courses
    .filter((c) => c.cycle === 1 && categoryLabels.get(c.category.trim().toLowerCase().replace(/[-_]/g, ' ')) !== 'Espacio electivo')
    .map((c) => c.name.trim()).filter(Boolean);
  return { cycles, required, elective, total, requiredCourses, firstCycle };
}

function creditsSentence(f: ReturnType<typeof documentalPlanFacts>) {
  if (f.total === null) return '';
  if (f.required !== null && f.elective !== null && f.elective > 0) {
    return `${numbers.format(f.total)} créditos, ${numbers.format(f.required)} obligatorios y ${numbers.format(f.elective)} electivos`;
  }
  return `${numbers.format(f.total)} créditos`;
}

export function documentalPlanFaq(university: University, plan: DocumentalPlan) {
  const f = documentalPlanFacts(plan);
  const short = university.short || university.name;
  const inShort = /^la /i.test(short) ? short : `la ${short}`;
  const edition = plan.period || String(plan.year);
  const faq: { question: string; answer: string }[] = [];
  const credits = creditsSentence(f);
  if (credits) {
    faq.push({
      question: `¿Cuántos créditos tiene ${plan.name} en ${inShort}?`,
      answer: `El plan ${edition} de ${plan.name} pide ${credits}.`,
    });
  }
  if (f.cycles > 0) {
    faq.push({
      question: `¿Cuántos ciclos dura ${plan.name} en ${inShort}?`,
      answer: `El plan ${edition} reparte los cursos en ${f.cycles} ciclos.`,
    });
  }
  if (f.requiredCourses > 0) {
    faq.push({
      question: `¿Cuántos cursos obligatorios tiene ${plan.name} en ${inShort}?`,
      answer: `Tiene ${f.requiredCourses} cursos obligatorios.` +
        (f.elective ? ` Además completas ${numbers.format(f.elective)} créditos con cursos electivos.` : ''),
    });
  }
  if (f.firstCycle.length) {
    faq.push({
      question: `¿Qué cursos se llevan en el primer ciclo de ${plan.name} en ${inShort}?`,
      answer: `En el ciclo 1 se llevan ${joinNames(f.firstCycle)}.`,
    });
  }
  if (sourceLink(plan.source, 'x')) {
    faq.push({
      question: `¿Dónde está el plan de estudios oficial?`,
      answer: `La ${university.name} publica el plan en un documento. El enlace al plan oficial está al inicio de esta página.`,
    });
  }
  return faq;
}

function revisedOn(raw: string | null | undefined) {
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return {
    iso: date.toISOString(),
    label: new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' }).format(date),
  };
}

export function documentalPlanRevised(plan: DocumentalPlan) {
  return revisedOn(plan.updatedAt)?.iso ?? null;
}

/**
 * Imagen de la malla por ciclos (Google Imágenes). Se dibujan los cursos de cada
 * ciclo salvo los electivos sueltos, que se cuentan al pie. La sirve
 * api/_lib/mallaImageResponse.ts con esta misma función.
 */
export function documentalPlanImage(university: University, plan: DocumentalPlan): { ref: MallaImageRef; input: MallaImageInput } {
  const groups = new Map<number | null, DocumentalCourse[]>();
  let electives = 0;
  for (const course of plan.courses) {
    if (categoryLabels.get(course.category.trim().toLowerCase().replace(/[-_]/g, ' ')) === 'Electivo') {
      electives += 1;
      continue;
    }
    const group = groups.get(course.cycle);
    if (group) group.push(course);
    else groups.set(course.cycle, [course]);
  }
  const columns = [...groups.entries()]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([cycle, courses]) => {
      const credits = courses.reduce((n, c) => n + (Number.isFinite(c.credits) ? c.credits! : 0), 0);
      return {
        label: cycle === null ? 'Sin ciclo' : `Ciclo ${cycle}`,
        sublabel: `${courses.length} ${courses.length === 1 ? 'curso' : 'cursos'}${credits ? ` · ${numbers.format(credits)} cr.` : ''}`,
        courses: courses.map((c) => ({ code: c.code, name: c.name.trim(), credits: Number.isFinite(c.credits) ? c.credits : null })),
      };
    });
  const facts = documentalPlanFacts(plan);
  const edition = plan.period || String(plan.year);
  const credits = creditsSentence(facts);
  const subtitle = [facts.cycles ? `${facts.cycles} ciclos` : '', credits].filter(Boolean).join(' · ');
  const input: MallaImageInput = {
    kicker: `${university.name} · Plan ${edition}`,
    title: `Malla curricular de ${plan.name}`,
    subtitle,
    columns,
    note: electives ? `No incluye ${electives} ${electives === 1 ? 'curso electivo' : 'cursos electivos'}` : null,
  };
  const short = university.short || university.name;
  const { width, height } = measureMallaImage(input);
  return {
    input,
    ref: {
      path: mallaImagePath(university.slug, plan.slug, plan.year, true),
      alt: `Malla curricular de ${plan.name} de la ${short}, plan ${edition}, con los cursos de cada ciclo`,
      width,
      height,
    },
  };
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
  const facts = documentalPlanFacts(plan);
  const short = university.short || university.name;
  const inShort = /^la /i.test(short) ? short : `la ${short}`;
  const credits = creditsSentence(facts);
  const summary = [facts.cycles > 0 ? `${facts.cycles} ciclos` : '', credits].filter(Boolean).join(' y ');
  const lead = (summary
    ? `La malla de ${plan.name} en ${inShort}, plan ${plan.period || String(plan.year)}, tiene ${summary}. `
    : `Consulta los cursos del plan ${plan.period || String(plan.year)}. `) +
    'Para confirmar qué plan te corresponde, revisa tu matrícula.';
  const faq = documentalPlanFaq(university, plan);
  const revised = revisedOn(plan.updatedAt);
  return `<article class="section-hero malla malla-doc"><div class="container">` +
    `<nav class="crumbs" aria-label="Migas de pan"><a href="/malla">Mallas curriculares</a> <span aria-hidden="true">/</span> ` +
    `<a href="/malla/${e(encodeURIComponent(university.slug))}">${e(university.name)}</a> <span aria-hidden="true">/</span> ` +
    `<span aria-current="page">${e(plan.name)} · ${edition}</span></nav>` +
    `<p class="kicker kicker--logo">${logo ? `<img class="uni-logo uni-logo--s" src="${e(logo)}" width="22" height="22" alt="">` : ''}${e(university.name)} · Plan ${edition}</p>` +
    `<h1 class="display malla__title">Malla curricular de ${e(plan.name)} en la ${e(university.name)}</h1>` +
    `<p class="malla__lead">${e(lead)}</p>` +
    (statHtml ? `<dl class="malla-stats">${statHtml}</dl>` : '') +
    (plan.notes.length ? `<section class="malla-doc__notes"><h2>Sobre este plan</h2><ul>${plan.notes.map(note => `<li>${e(note)}</li>`).join('')}</ul></section>` : '') +
    (source || archive || revised ? `<p class="malla-doc__sources">${[source, archive,
      revised ? `Datos revisados el <time datetime="${e(revised.iso)}">${e(revised.label)}</time>` : ''].filter(Boolean).join(' · ')}</p>` : '') +
    `<nav class="malla-doc__jump" aria-label="Ir a un ciclo">${ordered.map(([cycle]) =>
      `<a class="chip chip--s" href="#${e(anchor(cycle))}">${e(section(cycle))}</a>`).join('')}</nav>` +
    ordered.map(([cycle, courses]) => `<section class="malla-term" aria-labelledby="${e(anchor(cycle))}">` +
      `<header class="malla-term__head"><h2 id="${e(anchor(cycle))}">${e(section(cycle))}</h2></header>` +
      `<ul class="malla-term__list">${courses.map(renderCourse).join('')}</ul></section>`).join('') +
    mallaFigureHtml(documentalPlanImage(university, plan).ref,
      `La malla de ${plan.name} en una sola imagen, con los cursos de cada ciclo.`, e) +
    (faq.length ? `<section class="malla-faq"><h2>Preguntas frecuentes</h2>${faq.map((item) =>
      `<details><summary><h3>${e(item.question)}</h3></summary><p>${e(item.answer)}</p></details>`).join('')}</section>` : '') +
    '</div></article>';
}

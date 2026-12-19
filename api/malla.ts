import type { VercelRequest, VercelResponse } from '@vercel/node';
import type {
  PublicCurriculumPlan,
  PublicCurriculumProgramRow,
  PublicCurriculumUniversityRow,
} from '../src/domain/Curriculum.js';
import {
  buildIndexView,
  addDocumentUniversities, withDocumentEditions, buildDocumentView,
  buildNotFoundView,
  buildPlanView,
  buildUniversityView,
  mallaPath,
  PLAY_STORE_URL,
  type MallaListView,
  type MallaPageData,
  type MallaPlanView,
} from '../src/usecases/BuildCurriculumView.js';
import { appDb, one, rpc, RpcFailure, SLUG } from './_lib/appDb.js';
import { escapeHtml as e, sendPage, type CachePolicy } from './_lib/render.js';
import { areaPath, svgIcon } from '../src/lib/icons.js';
import { documentEditions, documentEdition } from './_lib/curriculumDocuments.js';
import { renderDocumentalPlan } from '../src/lib/documentalCurriculum.js';
import { mallaFigureHtml } from '../src/lib/mallaImage.js';
import { sendMallaImage } from './_lib/mallaImageResponse.js';

/**
 * Mallas públicas:
 *   /malla                               índice de universidades
 *   /malla/<uni>                         carreras por facultad
 *   /malla/<uni>/<programa>              plan VIGENTE (canonical estable)
 *   /malla/<uni>/<programa>/plan-<año>   versión; canonical a sí misma solo si
 *                                        difiere del vigente (lo decide la base)
 *
 * Datos: RPCs anónimas de la base de la APP (CAMBIO-0060, lista blanca).
 * Vista: src/usecases/BuildCurriculumView.ts, la MISMA que pinta React.
 * Spec: unsap/docs/calidad/specs/SPEC-0007-mallas-publicas.md
 */

const DATA_ID = '__MALLA_DATA__';

function crumbsHtml(page: MallaPageData) {
  return `<nav class="crumbs" aria-label="Migas de pan">${page.breadcrumbs
    .map((c, i) => (i === page.breadcrumbs.length - 1
      ? `<span aria-current="page">${e(c.name)}</span>`
      : `<a href="${e(c.path)}">${e(c.name)}</a>`))
    .join('<span aria-hidden="true">/</span>')}</nav>`;
}

/** HTML previo a React. Dice lo mismo que MallaPage.tsx (Google renderiza ambos). */
function planBody(v: MallaPlanView) {
  const stats = [
    [String(v.plan.requiredCredits), 'créditos obligatorios'],
    [String(v.stats.required), 'cursos obligatorios'],
    [String(v.stats.electives), 'electivas ofertadas'],
    [String(v.stats.prerequisites), 'prerrequisitos'],
  ].map(([n, l]) => `<div class="malla-stat"><dt>${e(l)}</dt><dd class="display">${e(n)}</dd></div>`).join('');

  const terms = v.terms.map((t) => (
    `<section class="malla-term" aria-labelledby="t-${e(t.key)}">` +
    `<header class="malla-term__head"><h2 id="t-${e(t.key)}">${e(t.label)}</h2>` +
    `<p class="kicker">${e(t.sublabel)} · ${e(String(t.credits))} cr.</p></header>` +
    `<ul class="malla-term__list">${t.courses.map((c) => (
      `<li class="malla-course${c.isElective ? ' malla-course--elective' : ''}" data-code="${e(c.code)}">` +
      `<span class="malla-course__code mono">${e(c.code)}</span>` +
      `<h3 class="malla-course__name">${e(c.name)}</h3>` +
      `<p class="malla-course__meta">${c.credits != null ? `${e(String(c.credits))} créditos` : ''}` +
      `${c.isElective ? ' · electiva' : ''}${c.hours ? ` · ${e(c.hours)}` : ''}</p>` +
      (c.prereqs.length ? `<p class="malla-course__req">Requiere: ${c.prereqs.map((r) => `<span class="mono">${e(r)}</span>`).join(', ')}</p>` : '') +
      (c.requiredCreditsPrereq ? `<p class="malla-course__req">Requiere ${e(String(c.requiredCreditsPrereq))} créditos aprobados</p>` : '') +
      (c.libraryPath ? `<a class="malla-course__lib" href="${e(c.libraryPath)}">${c.materialCount} materiales</a>` : '') +
      `</li>`
    )).join('')}</ul></section>`
  )).join('');

  const versions = v.versions.length > 1
    ? `<nav class="malla-versions" aria-label="Versiones del plan"><span class="kicker">Planes</span>${v.versions
        .map((x) => `<a class="chip chip--s${x.year === v.plan.year ? ' chip--active' : ''}" href="${e(x.path)}">${x.year}${x.isCurrent ? ' · vigente' : ''}</a>`)
        .join('')}</nav>`
    : '';

  const faq = `<section class="malla-faq"><h2>Preguntas frecuentes</h2>${v.faq
    .map((f) => `<details><summary><h3>${e(f.q)}</h3></summary><p>${e(f.a)}</p></details>`).join('')}</section>`;

  const related = v.related.length
    ? `<section class="malla-related"><h2>Otras carreras de la ${e(v.university.shortName)}</h2><ul>${v.related
        .map((r) => `<li><a class="chip" href="${e(r.path)}">${e(r.label)}</a></li>`).join('')}</ul></section>`
    : '';

  return (
    `<article class="section-hero malla"><div class="container">` +
    crumbsHtml(v) +
    `<p class="kicker kicker--logo">${v.university.logo ? `<img class="uni-logo uni-logo--s" src="${e(v.university.logo)}" alt="" width="22" height="22">` : ''}${e(v.university.shortName)}${v.program.faculty ? ` · ${e(v.program.faculty)}` : ''} · Plan ${v.plan.year}${v.plan.isCurrent ? ' vigente' : ''}</p>` +
    `<h1 class="display malla__title">${e(v.heading)}</h1>` +
    `<p class="malla__lead">Cursos por semestre, créditos y prerrequisitos del plan de estudios ${v.plan.year} de ${e(v.program.name)} en la ${e(v.university.name)}.</p>` +
    versions +
    `<dl class="malla-stats">${stats}</dl>` +
    `<div class="malla-grid">${terms}</div>` +
    (v.image ? mallaFigureHtml(v.image, planImageCaption(v), e) : '') +
    faq +
    related +
    `<p class="malla-source">Fuente: <a href="${e(v.plan.sourceUrl)}" rel="nofollow noopener">plan de estudios oficial</a>. ` +
    `UniCali es un proyecto independiente y no está afiliado a la ${e(v.university.shortName)}.</p>` +
    `<p>${v.libraryPath ? `<a href="${e(v.libraryPath)}">Exámenes y apuntes de ${e(v.program.name)}</a> · ` : ''}` +
    `${v.calculatorPath ? `<a href="${e(v.calculatorPath)}">Promedio ponderado de ${e(v.program.name)}</a> · ` : ''}` +
    `<a href="${PLAY_STORE_URL}" rel="noopener">Lleva tu avance en la app UniCali</a></p>` +
    `</div></article>`
  );
}

/** Pie de la imagen de la malla. Lo repite MallaPage.tsx. */
const planImageCaption = (v: MallaPlanView) =>
  `La malla de ${v.program.name} en una sola imagen, con los cursos obligatorios de cada semestre.`;

function listBody(v: MallaListView) {
  return (
    `<article class="section-hero malla"><div class="container">` +
    crumbsHtml(v) +
    `<p class="kicker kicker--logo">${v.logo ? `<img class="uni-logo uni-logo--m" src="${e(v.logo)}" alt="" width="40" height="40">` : ''}Mallas curriculares</p>` +
    `<h1 class="display malla__title">${e(v.heading)}</h1><p class="malla__lead">${e(v.intro)}</p>` +
    // Misma caja que SearchBox (inerte hasta que monta React): sin salto de diseño.
    `<div class="search search--hero" role="search"><div class="search__field">` +
    `<input class="search__input" type="search" aria-label="Buscar universidad, carrera o curso" ` +
    `placeholder="Busca tu carrera o un curso: «sistemas», «cálculo 2», «UCSM»…" disabled></div></div>` +
    v.groups.map((g) => (
      `<section class="malla-list"><h2>${e(g.title)}</h2><ul>${g.items
        .map((i) => `<li><a class="malla-list__item minimal-card${i.logo || i.icon ? ' malla-list__item--logo' : ''}" href="${e(i.path)}">` +
          (i.logo ? `<img class="uni-logo uni-logo--l" src="${e(i.logo)}" alt="" width="48" height="48" loading="lazy">` : '') +
          (!i.logo && i.icon ? `<span class="area-ico area-ico--${i.icon}">${svgIcon(areaPath(i.icon), 22)}</span>` : '') +
          `<span class="malla-list__label">${e(i.label)}</span><span class="kicker">${e(i.meta)}</span></a></li>`)
        .join('')}</ul></section>`
    )).join('') +
    `</div></article>`
  );
}

function send(response: VercelResponse, page: MallaPageData, status: number, cache: CachePolicy) {
  const body = page.kind === 'plan' ? planBody(page)
    : page.kind === 'document' ? renderDocumentalPlan(page.university,page.plan)
    : page.kind === 'not_found'
      ? `<article class="section-hero malla"><div class="container">${crumbsHtml(page)}<h1 class="display malla__title">Esta malla no está publicada</h1><p class="malla__lead"><a href="/malla">Ver todas las mallas</a></p></div></article>`
      : listBody(page);
  const jsonLd = page.kind === 'not_found' ? undefined : page.jsonLd;
  return sendPage(response, {
    head: { ...page.head, canonical: status === 200 ? page.head.canonical : null, jsonLd },
    body, data: page, dataId: DATA_ID, status, cache,
  });
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  // Imagen de la malla (/malla/…/malla-curricular-….svg, ver vercel.json).
  if (request.query.file !== undefined) return sendMallaImage(request, response);
  const uni = one(request.query.uni);
  const program = one(request.query.program);
  const planParam = one(request.query.plan);

  if ([uni, program].some((s) => s !== undefined && (!SLUG.test(s) || s.length > 100))) {
    return send(response, buildNotFoundView(), 404, 'error');
  }
  let planYear: number | null = null;
  if (planParam !== undefined) {
    const m = /^plan-(\d{4})$/.exec(planParam);
    if (!m) return send(response, buildNotFoundView(), 404, 'error');
    planYear = Number(m[1]);
  }

  const db = appDb();
  try {
    if (!uni) {
      const [rows, editions] = await Promise.all([rpc<PublicCurriculumUniversityRow[]>(db, 'get_public_curriculum_index', {}),documentEditions(db)]);
      if (!rows?.length && !editions.length) return send(response, buildNotFoundView(), 404, 'error');
      return send(response, addDocumentUniversities(buildIndexView(rows ?? []),editions), 200, 'short');
    }
    if (!program) {
      const [rows, editions] = await Promise.all([rpc<PublicCurriculumProgramRow[]>(db, 'get_public_curriculum_university', {
        p_university_slug: uni,
      }),documentEditions(db,uni)]);
      const view = withDocumentEditions(uni, buildUniversityView(rows ?? []), editions);
      return view ? send(response, view, 200, 'page') : send(response, buildNotFoundView(), 404, 'error');
    }
    const [data, siblings] = await Promise.all([
      rpc<PublicCurriculumPlan | null>(db, 'get_public_curriculum_plan', {
        p_university_slug: uni, p_program_slug: program, p_plan_year: planYear,
      }),
      // Enlazado lateral: un extra, nunca motivo de 503.
      rpc<PublicCurriculumProgramRow[]>(db, 'get_public_curriculum_university', { p_university_slug: uni })
        .catch(() => [] as PublicCurriculumProgramRow[]),
    ]);
    if (!data || data.v !== 1) {
      if (planYear !== null) {
        const doc = await documentEdition(db,uni,program,planYear);
        if (doc) return send(response,buildDocumentView(uni,doc),200,'page');
      } else {
        const [latest] = await documentEditions(db,uni,program);
        if (latest) return response.redirect(307,mallaPath(uni,program,latest.plan_year));
      }
      return send(response, buildNotFoundView(), 404, 'error');
    }

    // /plan-<año> del vigente duplica la URL estable: 308 a la canonical.
    if (planYear !== null && data.plan.is_current) {
      response.setHeader('cache-control', 'public, s-maxage=86400');
      return response.redirect(308, mallaPath(uni, program));
    }
    return send(response, buildPlanView(data, siblings ?? []), 200, 'page');
  } catch (err) {
    if (err instanceof RpcFailure) {
      response.setHeader('retry-after', '120');
      return send(response, buildNotFoundView(), 503, 'error');
    }
    throw err;
  }
}

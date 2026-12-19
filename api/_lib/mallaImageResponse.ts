import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PublicCurriculumPlan } from '../../src/domain/Curriculum.js';
import { buildDocumentView, buildPlanView, mallaPlanImageInput } from '../../src/usecases/BuildCurriculumView.js';
import { documentalPlanImage } from '../../src/lib/documentalCurriculum.js';
import { renderMallaImageSvg, type MallaImageInput } from '../../src/lib/mallaImage.js';
import { appDb, one, rpc, RpcFailure, SLUG } from './appDb.js';
import { documentEdition } from './curriculumDocuments.js';

/**
 * Imagen de una malla (SVG), junto a su página:
 *   /malla/<uni>/<programa>/malla-curricular-<programa>-<uni>-<año>.svg           plan vigente
 *   /malla/<uni>/<programa>/plan-<año>/malla-curricular-<programa>-<uni>-<año>.svg edición
 *
 * La sirve api/malla.ts cuando el rewrite trae `file` (el plan Hobby de Vercel
 * admite 12 funciones y ya están todas). Mismos datos y misma vista que la
 * página: la ruta esperada la calcula
 * BuildCurriculumView (o documentalPlanImage) y cualquier otra devuelve 404,
 * para que no existan dos URL de la misma imagen.
 */

const FILE = /^malla-curricular-[a-z0-9-]+\.svg$/;

function sendSvg(response: VercelResponse, input: MallaImageInput) {
  response.setHeader('content-type', 'image/svg+xml; charset=utf-8');
  // Mismo ritmo que la página: datos que cambian por semestre.
  response.setHeader('cache-control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  return response.status(200).send(renderMallaImageSvg(input));
}

const notFound = (response: VercelResponse) => {
  response.setHeader('cache-control', 'public, s-maxage=300');
  return response.status(404).send('Not found');
};

export async function sendMallaImage(request: VercelRequest, response: VercelResponse) {
  const uni = one(request.query.uni);
  const program = one(request.query.program);
  const planParam = one(request.query.plan);
  const file = one(request.query.file);

  if (!uni || !program || !file || !FILE.test(file)) return notFound(response);
  if ([uni, program].some((s) => !SLUG.test(s) || s.length > 100)) return notFound(response);
  let planYear: number | null = null;
  if (planParam !== undefined) {
    const m = /^plan-(\d{4})$/.exec(planParam);
    if (!m) return notFound(response);
    planYear = Number(m[1]);
  }
  const requested = `/malla/${uni}/${program}${planParam ? `/${planParam}` : ''}/${file}`;

  const db = appDb();
  try {
    const data = await rpc<PublicCurriculumPlan | null>(db, 'get_public_curriculum_plan', {
      p_university_slug: uni, p_program_slug: program, p_plan_year: planYear,
    });
    if (data && data.v === 1) {
      const view = buildPlanView(data);
      if (!view.image) return notFound(response);
      // /plan-<año> del vigente: la imagen vive junto a la URL estable.
      if (view.image.path !== requested) {
        if (planYear !== null && data.plan.is_current) return response.redirect(308, view.image.path);
        return notFound(response);
      }
      return sendSvg(response, mallaPlanImageInput(view));
    }
    if (planYear === null) return notFound(response);
    const doc = await documentEdition(db, uni, program, planYear);
    if (!doc) return notFound(response);
    const { university } = buildDocumentView(uni, doc);
    const image = documentalPlanImage(university, doc);
    if (image.ref.path !== requested) return notFound(response);
    return sendSvg(response, image.input);
  } catch (err) {
    if (err instanceof RpcFailure) {
      response.setHeader('retry-after', '120');
      response.setHeader('cache-control', 'public, s-maxage=300');
      return response.status(503).send('No disponible');
    }
    throw err;
  }
}

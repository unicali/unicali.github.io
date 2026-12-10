import { webAuthClient } from './webAuth';
import {
  toBoardMeta, toHistogram, toHistory, toInviteCode, toMyCourses, toRankingView, toSectionRanking,
  type BoardMeta, type Histogram, type HistoryPoint, type MyCourse, type RankingMetric, type RankingScope,
  type RankingView, type SectionRanking,
} from '../domain/Ranking';

/**
 * Ranking académico de miembro en la web (SPEC-0009). SOLO LECTURA, con las
 * mismas funciones que la app y ninguna nueva:
 *   · get_career_ranking: el servidor decide cohorte, periodo, reciprocidad,
 *     quórum y desbloqueo. Carrera y periodo son pistas que ignora (van vacías);
 *     `p_scope` siempre explícito.
 *   · get_grade_histogram / get_course_ranking: agregados y alias, con quórum.
 *   · get_my_period_grades / get_my_academic_history: SOLO lo propio (auth.uid()).
 *   · get_my_ranking_invite / report_ranking_invite_landed: invitación de cohorte.
 * La web nunca escribe notas, libreta ni alias: eso exige la app (portal + App Check).
 */

export type RankingLoad =
  | { kind: 'signed_out' }
  | { kind: 'view'; view: RankingView }
  | { kind: 'error' };

async function signedInClient() {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  return session && !session.user.is_anonymous ? db : null;
}

export async function loadRanking(scope: 'unlock' | RankingScope = 'unlock'): Promise<RankingLoad> {
  const db = await signedInClient();
  if (!db) return { kind: 'signed_out' };
  const { data, error } = await db.rpc('get_career_ranking', { p_career: '', p_period: '', p_limit: 100, p_scope: scope });
  if (error) {
    // Sin perfil de campus o sin cuenta real: el servidor lo dice con 42501 / ACCOUNT_REQUIRED.
    if (error.code === '42501' || /ACCOUNT_REQUIRED|APP_CHECK_REQUIRED/.test(error.message ?? '')) {
      return { kind: 'view', view: { kind: 'needs_account' } };
    }
    return { kind: 'error' };
  }
  return { kind: 'view', view: toRankingView(data) };
}

/**
 * Ranking por semestre y acumulado (CAMBIO-0080, get_ranking_board). Con el semestre
 * vigente y la métrica «semestre», el servidor devuelve exactamente lo de hoy.
 * `p_enrollment` no se envía: la carrera la decide el servidor (multicarrera, apagado).
 */
export async function loadBoard(
  period: string | null,
  metric: RankingMetric,
  scope: 'unlock' | RankingScope = 'unlock',
): Promise<{ load: RankingLoad; meta: BoardMeta | null }> {
  const db = await signedInClient();
  if (!db) return { load: { kind: 'signed_out' }, meta: null };
  const { data, error } = await db.rpc('get_ranking_board', {
    p_period: period, p_metric: metric, p_scope: scope, p_limit: 100,
  });
  if (error) {
    if (error.code === '42501' || /ACCOUNT_REQUIRED|APP_CHECK_REQUIRED/.test(error.message ?? '')) {
      return { load: { kind: 'view', view: { kind: 'needs_account' } }, meta: null };
    }
    return { load: { kind: 'error' }, meta: null };
  }
  return { load: { kind: 'view', view: toRankingView(data) }, meta: toBoardMeta(data) };
}

export async function loadHistogram(period: string | null): Promise<Histogram | null> {
  const db = await signedInClient();
  if (!db) return null;
  const { data, error } = await db.rpc('get_grade_histogram', { p_career: '', p_period: period ?? '' });
  return error ? null : toHistogram(data);
}

export async function loadHistory(): Promise<HistoryPoint[]> {
  const db = await signedInClient();
  if (!db) return [];
  const { data, error } = await db.rpc('get_my_academic_history');
  return error ? [] : toHistory(data);
}

export async function loadMyCourses(period: string | null): Promise<MyCourse[]> {
  const db = await signedInClient();
  if (!db || !period) return [];
  const { data, error } = await db.rpc('get_my_period_grades', { p_period: period });
  return error ? [] : toMyCourses(data).courses;
}

export async function loadSectionRanking(course: MyCourse, period: string | null, limit = 30): Promise<SectionRanking | null> {
  const db = await signedInClient();
  if (!db || !period) return null;
  const { data, error } = await db.rpc('get_course_ranking', {
    p_course_name: course.name,
    p_group_code: course.group ?? '',
    p_period: period,
    p_limit: Math.min(Math.max(limit, 1), 50),
  });
  return error ? null : toSectionRanking(data);
}

export async function getMyInviteUrl(): Promise<string | null> {
  const db = await signedInClient();
  if (!db) return null;
  const { data, error } = await db.rpc('get_my_ranking_invite');
  if (error || !data || typeof data !== 'object') return null;
  const url = (data as Record<string, unknown>).url;
  // Solo un enlace propio: nunca se comparte una URL que el servidor no construyó así.
  return typeof url === 'string' && /^https:\/\/www\.unicali\.app\/r\/[1-9A-HJ-NP-Za-km-z]{10}$/.test(url) ? url : null;
}

export interface InviteSummary { career: string | null; admissionYear: number | null; university: string | null }

/** Datos AGREGADOS de una invitación (los mismos de la vista previa pública). */
export async function getInviteSummary(rawCode: string | null): Promise<InviteSummary | null> {
  const code = toInviteCode(rawCode);
  if (!code) return null;
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_ranking_invite_public', { p_code: code });
  if (error || !data || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  return {
    career: typeof o.career === 'string' ? o.career : null,
    admissionYear: typeof o.admission_year === 'number' ? o.admission_year : null,
    university: typeof o.university === 'string' ? o.university : null,
  };
}

/** Una vez por pestaña y código: recargar la página no infla la medición. */
export async function reportInviteLanded(rawCode: string | null): Promise<void> {
  const code = toInviteCode(rawCode);
  if (!code) return;
  const key = `ranking-invite-landed:${code}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
  const db = await signedInClient();
  if (db) await db.rpc('report_ranking_invite_landed', { p_code: code });
}

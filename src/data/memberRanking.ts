import { webAuthClient } from './webAuth';
import { toInviteCode, toRankingView, type RankingScope, type RankingView } from '../domain/Ranking';

/**
 * Ranking académico de miembro en la web (SPEC-0009). Solo lectura, mismos
 * contratos que la app:
 *   · get_career_ranking: el servidor decide cohorte, periodo, reciprocidad,
 *     quórum y desbloqueo. Los parámetros de carrera y periodo son pistas que el
 *     servidor ignora (se mandan vacíos); `p_scope` siempre explícito.
 *   · get_my_ranking_invite: el enlace de MI cohorte (no da acceso a nada).
 *   · report_ranking_invite_landed: mide si una invitación llegó a su cohorte o
 *     se reenvió a otra. Con tope por hora en el servidor.
 * La web nunca escribe notas, libreta ni alias: eso exige la app (portal + App Check).
 */

export type RankingLoad =
  | { kind: 'signed_out' }
  | { kind: 'view'; view: RankingView }
  | { kind: 'error' };

export async function loadRanking(scope: 'unlock' | RankingScope = 'unlock'): Promise<RankingLoad> {
  const db = await webAuthClient();
  const { data: { session } } = await db.auth.getSession();
  if (!session || session.user.is_anonymous) return { kind: 'signed_out' };
  const { data, error } = await db.rpc('get_career_ranking', {
    p_career: '',
    p_period: '',
    p_limit: 50,
    p_scope: scope,
  });
  if (error) {
    // Sin perfil de campus o sin cuenta real: el servidor lo dice con 42501 / ACCOUNT_REQUIRED.
    if (error.code === '42501' || /ACCOUNT_REQUIRED|APP_CHECK_REQUIRED/.test(error.message ?? '')) {
      return { kind: 'view', view: { kind: 'needs_account' } };
    }
    return { kind: 'error' };
  }
  return { kind: 'view', view: toRankingView(data) };
}

export async function getMyInviteUrl(): Promise<string | null> {
  const db = await webAuthClient();
  const { data, error } = await db.rpc('get_my_ranking_invite');
  if (error || !data || typeof data !== 'object') return null;
  const url = (data as Record<string, unknown>).url;
  // Solo un enlace propio: nunca se comparte una URL que el servidor no haya construido así.
  return typeof url === 'string' && /^https:\/\/www\.unicali\.app\/r\/[1-9A-HJ-NP-Za-km-z]{10}$/.test(url) ? url : null;
}

export interface InviteSummary {
  career: string | null;
  admissionYear: number | null;
  university: string | null;
}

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
  const db = await webAuthClient();
  await db.rpc('report_ranking_invite_landed', { p_code: code });
}

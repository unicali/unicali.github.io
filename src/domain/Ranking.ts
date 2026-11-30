/**
 * Ranking académico en la web (SPEC-0009). Dominio puro: traduce la respuesta de
 * `get_career_ranking` a un tipo cerrado que la UI recorre con un switch.
 *
 * La web es de SOLO LECTURA: quién entra, contra quién se compara y en qué
 * periodo lo decide el servidor (cohorte = el snapshot propio, reciprocidad,
 * quórum, desbloqueo por promoción). Esta capa no decide nada de seguridad, y
 * por diseño DESCARTA lo que la vista no necesita: `user_id` (el de los demás es
 * un uuid aleatorio por petición, pero no hay motivo para tenerlo en memoria) y
 * `avatar_url` (el propio es una foto de Google: la web no la muestra aquí).
 */

export const RANKING_INVITE_CODE = /^[1-9A-HJ-NP-Za-km-z]{10}$/;

export const toInviteCode = (raw: string | null | undefined): string | null =>
  raw && RANKING_INVITE_CODE.test(raw) ? raw : null;

export type RankingScope = 'career' | 'promotion';

export interface RankingRow {
  rank: number | null;
  alias: string; // «Anónimo» si nunca eligió alias
  average: number;
  delta: number;
  isMe: boolean;
}

export type RankingTask = 'alias' | 'grades' | 'transcript' | 'year';

export type RankingView =
  /** Sin perfil de campus: se completa el registro. */
  | { kind: 'needs_account' }
  /** Falta algo que solo se hace en la app (alias, notas al día, libreta, año de ingreso). */
  | { kind: 'needs_app'; pending: RankingTask[]; base: RankingBase }
  /** Dentro y al día, pero la cohorte aún no llega al mínimo. */
  | { kind: 'forming'; missing: number; filled: number; slots: number; base: RankingBase }
  /** Entraron suficientes, pero hay compañeros atrasados: se reabre sola. */
  | { kind: 'paused'; staleCount: number; base: RankingBase }
  | { kind: 'open'; rows: RankingRow[]; me: RankingRow | null; total: number; base: RankingBase };

export interface RankingBase {
  scope: RankingScope;
  career: string | null;
  admissionYear: number | null;
  period: string | null;
  promotionAvailable: boolean;
  inviteEnabled: boolean;
}

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Alias de ranking: el servidor ya lo valida; aquí solo se acota por si acaso. */
const toAlias = (v: unknown): string => {
  const s = str(v);
  return s ? s.slice(0, 24) : 'Anónimo';
};

function toRow(r: unknown): RankingRow | null {
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;
  return {
    rank: int(o.rank),
    alias: toAlias(o.nickname),
    average: num(o.ranking_average),
    delta: num(o.delta),
    isMe: o.is_current_user === true,
  };
}

export function toRankingView(raw: unknown): RankingView {
  if (!raw || typeof raw !== 'object') return { kind: 'needs_account' };
  const o = raw as Record<string, unknown>;
  const access = str(o.access) ?? 'ok';
  const base: RankingBase = {
    scope: o.scope === 'promotion' ? 'promotion' : 'career',
    career: str(o.career),
    admissionYear: int(o.admission_year),
    period: str(o.period),
    promotionAvailable: o.promotion_available === true,
    inviteEnabled: o.invite_enabled !== false,
  };
  if (access === 'needs_account' || o.requires_account === true) return { kind: 'needs_account' };

  const pending: RankingTask[] = [];
  if (o.has_alias === false) pending.push('alias');
  if (access === 'needs_capture' || access === 'stale') pending.push('grades');
  if (access === 'needs_transcript') pending.push('transcript');
  if (access === 'needs_year') pending.push('year');
  if (pending.length || access !== 'ok') {
    return { kind: 'needs_app', pending: pending.length ? pending : ['grades'], base };
  }

  const slots = Math.max(1, num(o.quorum_required, 5));
  const upToDate = num(o.total_participants);
  const stale = num(o.stale_count);
  if (o.quorum_met !== true) {
    const inside = num(o.cohort_size, upToDate + stale);
    // Misma regla que la app (cohortStateOf): entraron suficientes pero hay atrasados → pausa.
    if (inside >= slots && stale > 0) return { kind: 'paused', staleCount: stale, base };
    return {
      kind: 'forming',
      missing: Math.max(slots - upToDate, 1),
      filled: Math.min(upToDate, slots),
      slots,
      base,
    };
  }

  const rows = (Array.isArray(o.top) ? o.top : []).map(toRow).filter((r): r is RankingRow => r !== null);
  const meRaw = toRow(o.user_entry);
  const me = meRaw ? { ...meRaw, isMe: true, rank: meRaw.rank ?? int(o.user_rank) } : null;
  return { kind: 'open', rows, me, total: upToDate, base };
}

/** «Faltan 3 compañeros» / «Falta 1 compañero». Nunca el umbral («de 5»). */
export const missingText = (n: number): string =>
  n === 1 ? '¡Falta 1 compañero para activarlo!' : `¡Faltan ${n} compañeros para activarlo!`;

/** Etiqueta de la cohorte: «Ingreso 2025 · Economía» o la carrera. */
export function cohortLabel(b: RankingBase, titleCase: (s: string) => string = (s) => s): string {
  const career = b.career ? titleCase(b.career) : 'Tu carrera';
  return b.scope === 'promotion' && b.admissionYear ? `Ingreso ${b.admissionYear} · ${career}` : career;
}

/**
 * ¿La invitación con la que llegó es de OTRA cohorte? Solo es UX (decir «te
 * mostramos la tuya»): el servidor ya decide qué ranking ve cada uno, y mide el
 * reenvío por su cuenta (`report_ranking_invite_landed`).
 */
export function inviteIsForOthers(
  invite: { career: string | null; admissionYear: number | null } | null,
  base: RankingBase,
): boolean {
  if (!invite || !invite.career || !base.career) return false;
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  if (norm(invite.career) !== norm(base.career)) return true;
  return invite.admissionYear != null && base.admissionYear != null && invite.admissionYear !== base.admissionYear;
}

/** Carreras del portal en MAYÚSCULAS → formato de título en español. */
const SMALL = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'para', 'con', 'a']);
export function titleCaseEs(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toLocaleUpperCase('es') + w.slice(1)))
    .join(' ');
}

/**
 * Ranking académico en la web (SPEC-0009). Dominio puro, sin red ni React.
 *
 * La web es de SOLO LECTURA. Quién entra, contra quién se compara y en qué
 * periodo lo decide el servidor (cohorte = el snapshot propio, reciprocidad,
 * quórum, desbloqueo por promoción); esta capa no decide nada de seguridad.
 * Por diseño DESCARTA lo que la vista no necesita: `user_id` (el de los demás es
 * un uuid aleatorio por petición) y `avatar_url`. Nunca muestra códigos ni
 * nombres: la identidad en el ranking es el alias.
 *
 * La matemática de notas es espejo de la app (`grade_math.dart`): proyección =
 * acumulado × 100 / peso evaluado; curso cerrado (≥ 99.5 %) = acumulado;
 * promedio del semestre ponderado por créditos.
 */

export const RANKING_INVITE_CODE = /^[1-9A-HJ-NP-Za-km-z]{10}$/;

export const toInviteCode = (raw: string | null | undefined): string | null =>
  raw && RANKING_INVITE_CODE.test(raw) ? raw : null;

export type RankingScope = 'career' | 'promotion';

export interface RankingRow {
  rank: number | null;
  alias: string; // «Anónimo» si nunca eligió alias
  average: number;
  /** Puestos ganados (+) o perdidos (−) frente al corte anterior; null = sin comparación. */
  delta: number | null;
  isMe: boolean;
}

export type RankingTask = 'alias' | 'grades' | 'transcript' | 'year';

export interface RankingBase {
  scope: RankingScope;
  career: string | null;
  admissionYear: number | null;
  period: string | null;
  promotionAvailable: boolean;
  inviteEnabled: boolean;
}

export type RankingView =
  /** Sin perfil de campus: se completa el registro. */
  | { kind: 'needs_account' }
  /** Falta algo que solo se hace en la app (alias, notas al día, libreta, año). */
  | { kind: 'needs_app'; pending: RankingTask[]; done: RankingTask[]; base: RankingBase }
  /** Dentro y al día, pero aún no son suficientes. */
  | { kind: 'forming'; missing: number; filled: number; slots: number; base: RankingBase }
  /** Entraron suficientes, pero hay compañeros atrasados: se reabre sola. */
  | { kind: 'paused'; staleCount: number; base: RankingBase }
  /** El módulo aún no se abre para su promoción (CAMBIO-0061). */
  | { kind: 'locked'; base: RankingBase }
  /** Pidió un semestre que no cursó (CAMBIO-0080): nunca se muestra otro. */
  | { kind: 'unavailable'; base: RankingBase }
  | {
      kind: 'open';
      rows: RankingRow[];
      me: RankingRow | null;
      total: number;
      prevRank: number | null;
      prevTotal: number | null;
      prevPeriod: string | null;
      base: RankingBase;
    };

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const round2 = (v: number) => Math.round(v * 100) / 100;

/** El servidor valida el alias; aquí solo se acota por si acaso. */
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
    average: num(o.ranking_average ?? o.grade),
    delta: int(o.delta),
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
  if (access === 'locked') return { kind: 'locked', base };
  if (access === 'period_unavailable') return { kind: 'unavailable', base };

  // Los tres pasos de la puerta de la app, en su orden: alias → notas → libreta.
  const pending: RankingTask[] = [];
  const done: RankingTask[] = [];
  (o.has_alias === false ? pending : done).push('alias');
  if (access === 'needs_capture' || access === 'stale') pending.push('grades');
  else done.push('grades');
  if (access === 'needs_transcript') pending.push('transcript');
  else done.push('transcript');
  if (access === 'needs_year') pending.push('year');
  if (pending.length || access !== 'ok') {
    return { kind: 'needs_app', pending: pending.length ? pending : ['grades'], done, base };
  }

  const slots = Math.max(1, num(o.quorum_required, 5));
  const upToDate = num(o.total_participants);
  const stale = num(o.stale_count);
  if (o.quorum_met !== true) {
    const inside = num(o.cohort_size, upToDate + stale);
    // Misma regla que la app (cohortStateOf): entraron suficientes pero hay atrasados → pausa.
    if (inside >= slots && stale > 0) return { kind: 'paused', staleCount: stale, base };
    return { kind: 'forming', missing: Math.max(slots - upToDate, 1), filled: Math.min(upToDate, slots), slots, base };
  }

  const rows = (Array.isArray(o.top) ? o.top : []).map(toRow).filter((r): r is RankingRow => r !== null);
  const meRaw = toRow(o.user_entry);
  const me = meRaw ? { ...meRaw, isMe: true, rank: meRaw.rank ?? int(o.user_rank) } : null;
  return {
    kind: 'open', rows, me, total: upToDate,
    prevRank: int(o.prev_rank), prevTotal: int(o.prev_total), prevPeriod: str(o.prev_period), base,
  };
}

/* ── Mis cursos (get_my_period_grades: SOLO lo propio) ───────────────────── */

export const CLOSED_WEIGHT = 99.5;

export interface MyEvaluation { name: string; score: number | null; weight: number }
export interface MyCourse {
  name: string;
  group: string | null;
  credits: number | null;
  /** Lo que la persona ve como «su nota»: proyección, o el acumulado si está cerrado. */
  grade: number | null;
  gradedWeight: number;
  closed: boolean;
  evaluations: MyEvaluation[];
}

export function toMyCourses(raw: unknown): { period: string | null; courses: MyCourse[] } {
  if (!raw || typeof raw !== 'object') return { period: null, courses: [] };
  const o = raw as Record<string, unknown>;
  const list = Array.isArray(o.courses) ? o.courses : [];
  const courses = list.flatMap((c): MyCourse[] => {
    if (!c || typeof c !== 'object') return [];
    const r = c as Record<string, unknown>;
    const name = str(r.name);
    if (!name) return [];
    const accumulated = num(r.accumulated);
    const gradedWeight = num(r.graded_weight);
    const finalGrade = numOrNull(r.final_grade);
    const closed = finalGrade != null || gradedWeight >= CLOSED_WEIGHT;
    const grade = finalGrade ?? (gradedWeight >= CLOSED_WEIGHT
      ? round2(accumulated)
      : gradedWeight > 0 ? round2((accumulated * 100) / gradedWeight) : null);
    const evaluations = (Array.isArray(r.evaluations) ? r.evaluations : []).flatMap((e): MyEvaluation[] => {
      if (!e || typeof e !== 'object') return [];
      const x = e as Record<string, unknown>;
      const en = str(x.name);
      return en ? [{ name: en.slice(0, 60), score: numOrNull(x.score), weight: num(x.weight) }] : [];
    });
    return [{ name: name.slice(0, 90), group: str(r.group), credits: numOrNull(r.credits), grade, gradedWeight, closed, evaluations }];
  });
  return { period: str(o.period), courses };
}

/** Σ nota × créditos / Σ créditos; sin créditos, promedio simple (como la app). */
export function weightedAverage(courses: MyCourse[]): number | null {
  let w = 0, c = 0, s = 0, n = 0;
  for (const x of courses) {
    if (x.grade == null) continue;
    n++; s += x.grade;
    if (x.credits && x.credits > 0) { w += x.grade * x.credits; c += x.credits; }
  }
  if (!n) return null;
  return round2(c > 0 ? w / c : s / n);
}

/* ── Posición en la sección (get_course_ranking) ────────────────────────── */

export interface SectionRanking {
  access: string;
  open: boolean;
  rank: number | null;
  total: number;
  average: number | null;
  rows: RankingRow[];
  missing: number;
}

export function toSectionRanking(raw: unknown): SectionRanking {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const total = num(o.total_participants);
  const quorum = Math.max(1, num(o.quorum_required, 5));
  const access = str(o.access) ?? 'ok';
  const open = access === 'ok' && o.quorum_met === true;
  return {
    access,
    open,
    rank: open ? int(o.user_rank) : null,
    total,
    average: open ? numOrNull(o.cohort_average) : null,
    rows: open ? (Array.isArray(o.top) ? o.top : []).map(toRow).filter((r): r is RankingRow => r !== null) : [],
    missing: Math.max(quorum - total, 0),
  };
}

/* ── Niveles (get_grade_histogram: agregados de la cohorte) ─────────────── */

export type TierId = 'sobresaliente' | 'notable' | 'aprobado' | 'desaprobado';
export interface Tier { id: TierId; label: string; from: number; to: number }
/** Cubetas enteras del histograma: los cortes caen en números enteros. */
export const TIERS: Tier[] = [
  { id: 'sobresaliente', label: 'Sobresaliente', from: 18, to: 20 },
  { id: 'notable', label: 'Notable', from: 15, to: 17.99 },
  { id: 'aprobado', label: 'Aprobado', from: 11, to: 14.99 },
  { id: 'desaprobado', label: 'Desaprobado', from: 0, to: 10.99 },
];

export const tierOf = (avg: number): Tier =>
  TIERS.find((t) => avg >= t.from) ?? TIERS[TIERS.length - 1];

export interface Histogram { buckets: { floor: number; count: number }[]; size: number; average: number | null; open: boolean }

export function toHistogram(raw: unknown): Histogram {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const buckets = (Array.isArray(o.buckets) ? o.buckets : []).flatMap((b) => {
    if (!b || typeof b !== 'object') return [];
    const x = b as Record<string, unknown>;
    const floor = int(x.score_floor);
    const count = int(x.student_count);
    return floor != null && count != null && floor >= 0 && floor <= 20 && count >= 0 ? [{ floor, count }] : [];
  });
  return { buckets, size: num(o.cohort_size), average: numOrNull(o.cohort_average), open: o.quorum_met === true };
}

export function tierCounts(h: Histogram): Record<TierId, number> {
  const out: Record<TierId, number> = { sobresaliente: 0, notable: 0, aprobado: 0, desaprobado: 0 };
  for (const b of h.buckets) out[tierOf(b.floor).id] += b.count;
  return out;
}

/* ── Histórico (get_my_academic_history: SOLO lo propio) ────────────────── */

export interface HistoryPoint { period: string; average: number; credits: number | null; inProgress: boolean }

export function toHistory(raw: unknown): HistoryPoint[] {
  return (Array.isArray(raw) ? raw : []).flatMap((r) => {
    if (!r || typeof r !== 'object') return [];
    const o = r as Record<string, unknown>;
    const period = str(o.period);
    const average = numOrNull(o.average);
    return period && average != null ? [{ period, average, credits: numOrNull(o.credits), inProgress: o.in_progress === true }] : [];
  }).sort((a, b) => a.period.localeCompare(b.period));
}

/* ── Textos ─────────────────────────────────────────────────────────────── */

/** Solo lo que falta. Nunca el umbral («de 5»): suena a «somos pocos». */
export const missingText = (n: number): string =>
  n === 1 ? 'Falta 1 compañero para activarlo' : `Faltan ${n} compañeros para activarlo`;

export function cohortLabel(b: RankingBase, titleCase: (s: string) => string = (s) => s): string {
  const career = b.career ? titleCase(b.career) : 'Tu carrera';
  return b.scope === 'promotion' && b.admissionYear ? `${career} · Ingreso ${b.admissionYear}` : career;
}

/**
 * ¿La invitación con la que llegó es de OTRA cohorte? Solo es UX: el servidor
 * ya decide qué ranking ve cada uno y mide el reenvío por su cuenta.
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

const SMALL = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'para', 'con', 'a']);
/** Carreras y cursos del portal en MAYÚSCULAS → formato de título en español. */
export function titleCaseEs(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => {
      if (/^[ivx]+$/.test(w)) return w.toUpperCase(); // «cálculo iii» → «Cálculo III»
      return i > 0 && SMALL.has(w) ? w : w.charAt(0).toLocaleUpperCase('es') + w.slice(1);
    })
    .join(' ');
}

/** Iniciales y tono estables del alias (sin foto: la identidad aquí es el alias). */
export function aliasAvatar(alias: string): { initials: string; hue: number } {
  const clean = alias.replace(/[^\p{L}\p{N} ]/gu, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? '?').slice(0, 2)).toUpperCase();
  const hue = [...alias].reduce((a, c) => a + c.codePointAt(0)!, 0) % 360;
  return { initials, hue };
}

/* ── Filtros del ranking: semestre y métrica (CAMBIO-0080) ─────────────────── */

export type RankingMetric = 'semester' | 'cumulative';

export interface BoardPeriod { period: string; closed: boolean }

export interface BoardMeta {
  /** Semestres de la persona, del más nuevo al más viejo. Solo los que cursó. */
  periods: BoardPeriod[];
  metric: RankingMetric;
  /** El acumulado llega hasta aquí (con el semestre en curso, incluye sus parciales). */
  throughPeriod: string | null;
  currentPeriod: string | null;
  period: string | null;
}

const PERIOD = /^\d{4}-[A-Z]$/;

export function toBoardMeta(raw: unknown): BoardMeta {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const periods = (Array.isArray(o.available_periods) ? o.available_periods : []).flatMap((p): BoardPeriod[] => {
    if (!p || typeof p !== 'object') return [];
    const x = p as Record<string, unknown>;
    return typeof x.period === 'string' && PERIOD.test(x.period) ? [{ period: x.period, closed: x.closed === true }] : [];
  });
  const s = (v: unknown) => (typeof v === 'string' && PERIOD.test(v) ? v : null);
  return {
    periods,
    metric: o.metric === 'cumulative' ? 'cumulative' : 'semester',
    throughPeriod: s(o.through_period),
    currentPeriod: s(o.current_period),
    period: s(o.period),
  };
}

/** Lo que pide la URL, validado: un semestre fuera de su lista vuelve al vigente. */
export function resolveFilters(
  raw: { semestre: string | null; metrica: string | null },
  meta: BoardMeta | null,
): { period: string | null; metric: RankingMetric } {
  const metric: RankingMetric = raw.metrica === 'acumulado' ? 'cumulative' : 'semester';
  const wanted = raw.semestre && PERIOD.test(raw.semestre) ? raw.semestre : null;
  if (!wanted) return { period: null, metric };
  if (meta && meta.periods.length && !meta.periods.some((p) => p.period === wanted)) return { period: null, metric };
  return { period: wanted, metric };
}

/** «Semestre 2025-B», «Acumulado hasta 2026-A» o «Acumulado · con 2026-B en curso». */
export function boardHeading(meta: BoardMeta | null, period: string | null, metric: RankingMetric): string {
  const p = period ?? meta?.currentPeriod ?? null;
  if (!p) return 'Ranking académico';
  if (metric === 'semester') return `Semestre ${p}`;
  const open = meta?.currentPeriod != null && p === meta.currentPeriod;
  return open ? `Acumulado · con ${p} en curso` : `Acumulado hasta ${p}`;
}

/**
 * Frase de la flecha ▲▼ bajo «Tu posición» (CAMBIO-0081). El servidor compara a la MISMA gente
 * (quienes tienen el corte actual y el anterior), así que «antes #N de M» cuenta solo a esa gente.
 * Semestre → frente al semestre anterior; Acumulado → frente al acumulado hasta el semestre anterior.
 * Sin comparación (sin corte anterior, o bajo quórum) → null: no se dice nada, nunca «0».
 */
export function rankChangeText(
  c: { delta: number | null; prevRank: number | null; prevTotal: number | null; prevPeriod: string | null },
  metric: RankingMetric,
): string | null {
  if (c.delta == null || !c.prevPeriod) return null;
  const against = metric === 'cumulative' ? `tu acumulado hasta ${c.prevPeriod}` : c.prevPeriod;
  const n = Math.abs(c.delta);
  const head = c.delta > 0
    ? `Subiste ${n} ${n === 1 ? 'puesto' : 'puestos'} frente a ${against}`
    : c.delta < 0
      ? `Bajaste ${n} ${n === 1 ? 'puesto' : 'puestos'} frente a ${against}`
      : `Mismo puesto que en ${against}`;
  const before = c.prevRank != null && c.prevTotal != null
    ? ` (antes #${c.prevRank} de ${c.prevTotal}, contando solo a quienes estaban en ambos)`
    : '';
  return `${head}${before}.`;
}

// npm test  (node --test --experimental-strip-types)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aliasAvatar, boardHeading, cohortLabel, rankChangeText, resolveFilters, toBoardMeta, inviteIsForOthers, missingText, tierCounts, tierOf, titleCaseEs,
  toHistogram, toHistory, toInviteCode, toMyCourses, toRankingView, toSectionRanking, weightedAverage,
} from './Ranking.ts';

const open = {
  access: 'ok', quorum_met: true, quorum_required: 5, total_participants: 7, stale_count: 0, cohort_size: 7,
  scope: 'promotion', admission_year: 2025, career: 'ECONOMÍA', period: '2026-A', has_alias: true,
  promotion_available: true, invite_enabled: true, user_rank: 3, prev_rank: 5, prev_period: '2025-B',
  top: [
    { rank: 1, user_id: 'random-uuid', nickname: 'Ascensius', avatar_url: 'https://x/a.png', is_current_user: false, ranking_average: 16.78, delta: null },
    { rank: 2, user_id: 'random-uuid-2', nickname: null, avatar_url: null, is_current_user: false, ranking_average: 15.1 },
  ],
  user_entry: { rank: 3, user_id: 'my-real-uuid', nickname: null, avatar_url: 'https://lh3/me', is_current_user: true, ranking_average: 14.2, delta: 2 },
};

test('abierto: filas sin user_id ni foto; alias o «Anónimo»', () => {
  const v = toRankingView(open);
  assert.equal(v.kind, 'open');
  if (v.kind !== 'open') return;
  assert.equal(v.rows[1].alias, 'Anónimo');
  for (const r of [...v.rows, v.me!]) {
    assert.deepEqual(Object.keys(r).sort(), ['alias', 'average', 'delta', 'isMe', 'rank']);
  }
  assert.equal(v.me?.rank, 3);
  assert.equal(v.prevRank, 5);
  assert.equal(cohortLabel(v.base, titleCaseEs), 'Economía · Ingreso 2025');
});

test('puerta: pasos hechos y pendientes, en el orden de la app', () => {
  const s = toRankingView({ ...open, access: 'stale' });
  assert.equal(s.kind, 'needs_app');
  if (s.kind === 'needs_app') { assert.deepEqual(s.pending, ['grades']); assert.deepEqual(s.done, ['alias', 'transcript']); }
  const a = toRankingView({ ...open, has_alias: false, access: 'needs_transcript' });
  if (a.kind === 'needs_app') assert.deepEqual(a.pending, ['alias', 'transcript']);
  assert.equal(toRankingView({ ...open, access: 'needs_year' }).kind, 'needs_app');
  assert.equal(toRankingView({ ...open, access: 'needs_account' }).kind, 'needs_account');
  assert.equal(toRankingView(null).kind, 'needs_account');
  assert.equal(toRankingView({ ...open, access: 'raro' }).kind, 'needs_app', 'un acceso desconocido nunca es «ok»');
});

test('formación y pausa: solo lo que falta, nunca el umbral', () => {
  const f = toRankingView({ ...open, quorum_met: false, total_participants: 2, stale_count: 0, cohort_size: 2 });
  assert.equal(f.kind, 'forming');
  if (f.kind === 'forming') { assert.equal(f.missing, 3); assert.equal(f.filled, 2); }
  assert.equal(toRankingView({ ...open, quorum_met: false, total_participants: 3, stale_count: 2, cohort_size: 5 }).kind, 'paused');
  assert.equal(missingText(1), 'Falta 1 compañero para activarlo');
  assert.ok(!/\b5\b|de 5/.test(missingText(3)));
});

test('mis cursos: proyección como la app; cerrado = acumulado', () => {
  const { courses } = toMyCourses({
    period: '2026-B',
    courses: [
      { name: 'CÁLCULO FINANCIERO', group: 'C', credits: 3, accumulated: 6.79, graded_weight: 66,
        evaluations: [{ name: 'EXAMEN 1', score: 0, weight: 13 }] },
      { name: 'ÉTICA', group: 'A', credits: 2, accumulated: 15.4, graded_weight: 100, evaluations: [] },
      { name: 'SIN NOTAS', group: 'B', credits: 4, accumulated: 0, graded_weight: 0, evaluations: [] },
      { name: '', group: 'X' }, 'basura',
    ],
  });
  assert.equal(courses.length, 3);
  assert.equal(courses[0].grade, 10.29); // 6.79 × 100 / 66
  assert.equal(courses[1].grade, 15.4);
  assert.equal(courses[1].closed, true);
  assert.equal(courses[2].grade, null);
  assert.equal(weightedAverage(courses), 12.33); // (10.29×3 + 15.4×2) / 5
  assert.equal(weightedAverage([]), null);
});

test('sección: sin quórum no hay puesto ni lista', () => {
  const closed = toSectionRanking({ access: 'ok', quorum_met: false, quorum_required: 5, total_participants: 3, top: [{ rank: 1, nickname: 'x', grade: 18 }] });
  assert.equal(closed.open, false);
  assert.equal(closed.rows.length, 0);
  assert.equal(closed.missing, 2);
  const ok = toSectionRanking({ access: 'ok', quorum_met: true, total_participants: 9, user_rank: 4, cohort_average: 14.1, top: [{ rank: 1, nickname: 'basado', grade: 15.8, avatar_url: null }] });
  assert.equal(ok.rank, 4);
  assert.equal(ok.rows[0].average, 15.8);
  assert.equal(toSectionRanking({ access: 'locked', quorum_met: true, user_rank: 1 }).rank, null);
});

test('niveles: cubetas enteras a escalones, valores hostiles descartados', () => {
  const h = toHistogram({ quorum_met: true, cohort_size: 9, cohort_average: 14.2, buckets: [
    { score_floor: 10, student_count: 1 }, { score_floor: 11, student_count: 2 }, { score_floor: 15, student_count: 3 },
    { score_floor: 18, student_count: 3 }, { score_floor: 99, student_count: 5 }, { score_floor: 12, student_count: -4 },
  ] });
  assert.deepEqual(tierCounts(h), { sobresaliente: 3, notable: 3, aprobado: 2, desaprobado: 1 });
  assert.equal(tierOf(17.99).id, 'notable');
  assert.equal(tierOf(18).id, 'sobresaliente');
  assert.equal(tierOf(10.5).id, 'desaprobado');
});

test('histórico ordenado; filas inválidas fuera', () => {
  const h = toHistory([
    { period: '2026-B', average: 12.9, credits: null, in_progress: true },
    { period: '2025-A', average: 15.09, credits: 23 }, { period: null, average: 3 }, 'x',
  ]);
  assert.deepEqual(h.map((p) => p.period), ['2025-A', '2026-B']);
  assert.equal(h[1].inProgress, true);
});

test('código de invitación: solo base58×10', () => {
  assert.equal(toInviteCode('Z4bwfttP9h'), 'Z4bwfttP9h');
  for (const bad of ['', 'Z4bwfttP9', 'Z4bwfttP9h0', '0OIl000000', "x' or 1=1-", '../../etc', null, undefined]) {
    assert.equal(toInviteCode(bad as string), null);
  }
});

test('invitación reenviada a otra promoción o carrera', () => {
  const v = toRankingView(open);
  if (v.kind !== 'open') throw new Error();
  assert.equal(inviteIsForOthers({ career: 'Economía', admissionYear: 2025 }, v.base), false);
  assert.equal(inviteIsForOthers({ career: 'Economía', admissionYear: 2024 }, v.base), true);
  assert.equal(inviteIsForOthers({ career: 'Enfermería', admissionYear: 2025 }, v.base), true);
});

test('formato y avatar del alias', () => {
  assert.equal(titleCaseEs('CÁLCULO III DE INGENIERÍA'), 'Cálculo III de Ingeniería');
  assert.equal(aliasAvatar('Ascensius').initials, 'AS');
  assert.equal(aliasAvatar('El Búho').initials, 'EB');
  assert.equal(aliasAvatar('x').hue, aliasAvatar('x').hue);
});

test('filtros: semestres de la persona y métrica; nada inventado', () => {
  const meta = toBoardMeta({
    available_periods: [{ period: '2026-B', closed: false }, { period: '2026-A', closed: true }, { period: 'x', closed: true }, null],
    metric: 'cumulative', through_period: '2026-A', current_period: '2026-B', period: '2026-A',
  });
  assert.deepEqual(meta.periods.map((p) => p.period), ['2026-B', '2026-A']);
  assert.equal(meta.metric, 'cumulative');
  assert.deepEqual(resolveFilters({ semestre: '2026-A', metrica: 'acumulado' }, meta), { period: '2026-A', metric: 'cumulative' });
  // Un semestre que no cursó, o basura, vuelve al vigente.
  assert.deepEqual(resolveFilters({ semestre: '2019-A', metrica: 'semestre' }, meta), { period: null, metric: 'semester' });
  assert.deepEqual(resolveFilters({ semestre: "2026-A'; drop", metrica: 'x' }, meta), { period: null, metric: 'semester' });
  assert.equal(boardHeading(meta, '2025-B', 'semester'), 'Semestre 2025-B');
  assert.equal(boardHeading(meta, '2026-A', 'cumulative'), 'Acumulado hasta 2026-A');
  assert.equal(boardHeading(meta, null, 'cumulative'), 'Acumulado · con 2026-B en curso');
});

test('estados nuevos: bloqueado y semestre no cursado', () => {
  assert.equal(toRankingView({ ...open, access: 'locked' }).kind, 'locked');
  assert.equal(toRankingView({ ...open, access: 'period_unavailable' }).kind, 'unavailable');
});

test('flechas: null no es 0, y el texto distingue semestre de acumulado (CAMBIO-0081)', () => {
  const v = toRankingView({ ...open, prev_total: 46 });
  assert.equal(v.kind, 'open');
  if (v.kind !== 'open') return;
  assert.equal(v.rows[0].delta, null, 'un tercero sin flecha queda en null, no en 0');
  assert.equal(v.me?.delta, 2);
  assert.equal(v.prevTotal, 46);
  const base = { prevRank: 8, prevTotal: 46, prevPeriod: '2026-A' };
  assert.equal(rankChangeText({ ...base, delta: 3 }, 'semester'),
    'Subiste 3 puestos frente a 2026-A (antes #8 de 46, contando solo a quienes estaban en ambos).');
  assert.equal(rankChangeText({ ...base, delta: -1 }, 'cumulative'),
    'Bajaste 1 puesto frente a tu acumulado hasta 2026-A (antes #8 de 46, contando solo a quienes estaban en ambos).');
  assert.equal(rankChangeText({ ...base, delta: 0 }, 'semester')?.startsWith('Mismo puesto que en 2026-A'), true);
  assert.equal(rankChangeText({ ...base, delta: null }, 'semester'), null);
  assert.equal(rankChangeText({ ...base, delta: 2, prevPeriod: null }, 'semester'), null);
  assert.equal(rankChangeText({ delta: 2, prevRank: null, prevTotal: null, prevPeriod: '2026-A' }, 'semester'),
    'Subiste 2 puestos frente a 2026-A.');
});

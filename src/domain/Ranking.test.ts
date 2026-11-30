// node --test --experimental-strip-types src/domain/Ranking.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cohortLabel, inviteIsForOthers, missingText, titleCaseEs, toInviteCode, toRankingView } from './Ranking.ts';

const open = {
  access: 'ok', quorum_met: true, quorum_required: 5, total_participants: 7, stale_count: 0, cohort_size: 7,
  scope: 'promotion', admission_year: 2025, career: 'ECONOMÍA', period: '2026-A', has_alias: true,
  promotion_available: true, invite_enabled: true, user_rank: 3,
  top: [
    { rank: 1, user_id: 'random-uuid', nickname: 'Ascensius', avatar_url: 'https://x/a.png', is_current_user: false, ranking_average: 16.78, delta: null },
    { rank: 2, user_id: 'random-uuid-2', nickname: null, avatar_url: null, is_current_user: false, ranking_average: 15.1 },
  ],
  user_entry: { rank: 3, user_id: 'my-real-uuid', nickname: null, avatar_url: 'https://lh3/me', is_current_user: true, ranking_average: 14.2, delta: 2 },
};

test('abierto: filas sin user_id ni avatar, alias o «Anónimo»', () => {
  const v = toRankingView(open);
  assert.equal(v.kind, 'open');
  if (v.kind !== 'open') return;
  assert.equal(v.rows.length, 2);
  assert.equal(v.rows[1].alias, 'Anónimo');
  for (const r of [...v.rows, v.me!]) {
    assert.ok(!('user_id' in r) && !('avatar_url' in r) && !('avatarUrl' in r), 'no se guardan identidades');
  }
  assert.equal(v.me?.rank, 3);
  assert.equal(v.me?.isMe, true);
  assert.equal(cohortLabel(v.base, titleCaseEs), 'Ingreso 2025 · Economía');
});

test('falta algo que solo se hace en la app', () => {
  assert.deepEqual((toRankingView({ ...open, access: 'stale' }) as { pending: string[] }).pending, ['grades']);
  assert.deepEqual((toRankingView({ ...open, access: 'needs_transcript' }) as { pending: string[] }).pending, ['transcript']);
  assert.deepEqual((toRankingView({ ...open, access: 'needs_year' }) as { pending: string[] }).pending, ['year']);
  assert.deepEqual((toRankingView({ ...open, has_alias: false }) as { pending: string[] }).pending, ['alias']);
  assert.equal(toRankingView({ ...open, access: 'needs_account' }).kind, 'needs_account');
  assert.equal(toRankingView(null).kind, 'needs_account');
  // Un acceso desconocido nunca se trata como «ok».
  assert.equal(toRankingView({ ...open, access: 'locked' }).kind, 'needs_app');
});

test('en formación: solo lo que falta; en pausa si entraron suficientes', () => {
  const f = toRankingView({ ...open, quorum_met: false, total_participants: 2, stale_count: 0, cohort_size: 2 });
  assert.equal(f.kind, 'forming');
  if (f.kind === 'forming') { assert.equal(f.missing, 3); assert.equal(f.filled, 2); }
  const p = toRankingView({ ...open, quorum_met: false, total_participants: 3, stale_count: 2, cohort_size: 5 });
  assert.equal(p.kind, 'paused');
  assert.equal(missingText(1), '¡Falta 1 compañero para activarlo!');
  assert.ok(!missingText(3).includes('5'));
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
  assert.equal(inviteIsForOthers(null, v.base), false);
});

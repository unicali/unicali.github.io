import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DELETION_REASONS, alternativeFor, deletionOutcomeFromCode, farewellFor, parseDeletionDraft } from './AccountDeletion.ts';

test('traduce los códigos estables del servidor', () => {
  assert.equal(deletionOutcomeFromCode('REAUTH_REQUIRED'), 'reauth');
  assert.equal(deletionOutcomeFromCode('ACCOUNT_REQUIRED'), 'no_account');
  assert.equal(deletionOutcomeFromCode('ADMIN_ACCOUNT'), 'admin');
});

test('lo desconocido o un mensaje libre es un fallo, nunca un éxito', () => {
  assert.equal(deletionOutcomeFromCode(undefined), 'failed');
  assert.equal(deletionOutcomeFromCode('error: REAUTH_REQUIRED en …'), 'failed');
});

test('los motivos son los del CHECK de account_deletions', () => {
  assert.deepEqual(new Set(DELETION_REASONS.map((r) => r.code)), new Set([
    'no_lo_uso', 'no_me_sirvio', 'privacidad', 'errores', 'otra_cuenta', 'empezar_de_nuevo', 'mala_experiencia_comunidad', 'otro',
  ]));
});

test('borrador: tolerante y acotado', () => {
  assert.equal(parseDeletionDraft(null), null);
  assert.equal(parseDeletionDraft('{no json'), null);
  assert.equal(parseDeletionDraft('{"reason":"privacidad"}'), null, 'sin uid no hay borrador');
  const d = parseDeletionDraft(JSON.stringify({ uid: 'u1', reason: 'inventado', comment: 'x'.repeat(900) }));
  assert.equal(d?.reason, null);
  assert.equal(d?.comment.length, 500);
});

test('empezar de nuevo: sin retención y con la puerta de vuelta', () => {
  assert.equal(alternativeFor('otro'), null);
  assert.equal(alternativeFor(null), null);
  assert.match(alternativeFor('empezar_de_nuevo') ?? '', /crear tu cuenta otra vez/);
  assert.equal(farewellFor('empezar_de_nuevo').href, '/ingresar');
  assert.equal(farewellFor('errores').href, '/');
});

test('estilo: ningún texto visible usa dos puntos a mitad de frase', () => {
  for (const r of [...DELETION_REASONS.map((d) => d.code), null]) {
    for (const t of [alternativeFor(r), farewellFor(r).title, farewellFor(r).body]) {
      if (t) assert.doesNotMatch(t, /\S: \S/, t);
    }
  }
});
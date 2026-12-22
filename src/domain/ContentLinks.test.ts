// SPEC-0014 F1. Mismos casos que test/core/content_links_test.dart (app).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkTokens, splitLinks, isUnicaliLink, displayHostOf, hostLooksInternational } from './ContentLinks.ts';

const links = (s: string) => linkTokens(s).map((m) => m.text);

test('http, https y www.', () => {
  assert.deepEqual(links('mira https://unsa.edu.pe/admision y http://x.com'), ['https://unsa.edu.pe/admision', 'http://x.com']);
  assert.deepEqual(links('entra a www.google.com ya'), ['www.google.com']);
  assert.equal(linkTokens('www.google.com')[0].url.href, 'https://www.google.com/');
});

test('un dominio suelto NO es enlace', () => {
  assert.deepEqual(links('baja notas.pdf, ve a unsa.edu.pe o usa v1.2'), []);
});

test('la puntuación de la frase queda fuera', () => {
  assert.deepEqual(links('el grupo: https://chat.whatsapp.com/AbC123.'), ['https://chat.whatsapp.com/AbC123']);
  assert.deepEqual(links('¿viste https://x.com/a?'), ['https://x.com/a']);
  assert.deepEqual(links('(ver https://x.com/a)'), ['https://x.com/a']);
});

test('un paréntesis con pareja dentro del enlace se queda', () => {
  assert.deepEqual(links('https://es.wikipedia.org/wiki/Arequipa_(Perú)'), ['https://es.wikipedia.org/wiki/Arequipa_(Perú)']);
});

test('usuario en la URL se queda como texto', () => {
  assert.deepEqual(links('https://instagram.com@evil.com/login'), []);
});

test('esquemas peligrosos y hosts sin punto no son enlaces', () => {
  assert.deepEqual(links('javascript:alert(1) file:///etc http://localhost'), []);
});

test('no empieza pegado a una palabra o a una @', () => {
  assert.deepEqual(links('xhttps://x.com'), []);
  assert.deepEqual(links('correo@www.x.com'), []);
});

test('splitLinks conserva todo el texto, en orden', () => {
  const s = 'a https://x.com/b c';
  const pieces = splitLinks(s);
  assert.deepEqual(pieces.map((p) => p.kind), ['text', 'link', 'text']);
  assert.equal(pieces.map((p) => p.text).join(''), s);
});

test('UniCali por host exacto, nunca por subcadena', () => {
  assert.equal(isUnicaliLink(new URL('https://unicali.app/p/abc')), true);
  assert.equal(isUnicaliLink(new URL('https://www.unicali.app/')), true);
  assert.equal(isUnicaliLink(new URL('https://unicali.app.evil.com/')), false);
  assert.equal(isUnicaliLink(new URL('https://unicaIi.app/')), false);
});

test('host que se enseña y dominio internacional', () => {
  assert.equal(displayHostOf(new URL('https://WWW.Google.com/x')), 'google.com');
  assert.equal(hostLooksInternational(new URL('https://аpple.com')), true);
  assert.equal(hostLooksInternational(new URL('https://apple.com')), false);
});

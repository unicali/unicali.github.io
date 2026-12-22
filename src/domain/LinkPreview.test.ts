// SPEC-0014 F2. Mismos casos que test/features/campus/link_preview_card_test.dart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toLinkPreview, hasWideImage } from './LinkPreview.ts';

const whatsapp = {
  url: 'https://chat.whatsapp.com/AbC', host: 'chat.whatsapp.com', title: 'Estadistica Verano',
  description: 'WhatsApp Group Invite', site_name: 'WhatsApp.com',
  image_url: `https://media.unicali.app/l/${'a'.repeat(64)}.png`, image_width: 630, image_height: 630,
};

test('el caso real se decodifica y es compacto', () => {
  const p = toLinkPreview(whatsapp)!;
  assert.equal(p.title, 'Estadistica Verano');
  assert.equal(hasWideImage(p), false);
});

test('sin título o URL rara, no hay tarjeta', () => {
  assert.equal(toLinkPreview({ ...whatsapp, title: '' }), null);
  assert.equal(toLinkPreview({ ...whatsapp, url: 'javascript:alert(1)' }), null);
  assert.equal(toLinkPreview(null), null);
});

test('imagen de otro host se descarta', () => {
  const p = toLinkPreview({ ...whatsapp, image_url: 'https://tracker.example/p.png' })!;
  assert.equal(p.imageUrl, null);
});

test('1200x630 es apaisada', () => {
  assert.equal(hasWideImage(toLinkPreview({ ...whatsapp, image_width: 1200, image_height: 630 })!), true);
});

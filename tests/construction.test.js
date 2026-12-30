import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { generer, genererVideos } from '../outils/construire.mjs'; import { ANIMATIONS, FICHES } from '../docs/js/data/fiches.js';
test('la liste hors connexion est à jour (sinon : npm run build)', () => assert.equal(fs.readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), generer()));
test('la liste des animations est à jour (sinon : npm run build)', () => assert.equal(fs.readFileSync(new URL('../docs/js/data/videos.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), genererVideos()));
test('chaque animation existe, sans son, en H.264, lisible dès le début et sous 1 Mo', () => {
  const attendus = Object.values(ANIMATIONS).flatMap(a => a.vues.flatMap(v => [`${a.id}-${v}.mp4`, `${a.id}-${v}.jpg`])).sort();
  assert.deepEqual(fs.readdirSync(new URL('../docs/videos/', import.meta.url)).sort(), attendus);
  for (const n of Object.keys(ANIMATIONS)) assert.ok(FICHES[n], n);
  for (const f of attendus.filter(f => f.endsWith('.mp4'))) {
    const b = fs.readFileSync(new URL('../docs/videos/' + f, import.meta.url));
    assert.ok(b.length < 1e6, f); assert.ok(b.includes('avc1'), f); assert.ok(!b.includes('mp4a') && !b.includes('soun'), f); assert.ok(b.indexOf('moov') < b.indexOf('mdat'), f);
  }
});

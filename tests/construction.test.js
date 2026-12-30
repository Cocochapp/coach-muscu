import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { generer } from '../outils/construire.mjs';
test('la liste hors connexion est à jour (sinon : npm run build)', () => assert.equal(fs.readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'), generer()));

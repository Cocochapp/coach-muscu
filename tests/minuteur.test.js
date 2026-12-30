import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../docs/js/logique/minuteur.js';
const T = 1e12;
test('compte à rebours', () => { const m = M.demarrer(150, T); assert.equal(M.restant(m, T), 150); assert.equal(M.restant(m, T + 1500), 149); assert.equal(M.horloge(149), '2:29'); assert.equal(M.horloge(60), '1:00'); });
test('le temps reste juste après 100 s en veille', () => { const m = M.demarrer(150, T); assert.equal(M.restant(m, T + 100e3), 50); assert.equal(M.etat(m, T + 100e3), 'court'); });
test('+30 s pendant le repos, et après la fin', () => { const m = M.demarrer(60, T); assert.equal(M.restant(M.prolonger(m, 30, T + 10e3), T + 10e3), 80); assert.equal(M.restant(M.prolonger(m, 30, T + 90e3), T + 90e3), 30); });
test('sonne une fois, pas en retard', () => {
  const m = M.demarrer(60, T);
  assert.equal(M.etat(m, T + 60e3), 'sonne'); assert.equal(M.etat({ ...m, signale: true }, T + 61e3), 'depasse');
  assert.equal(M.etat(m, T + 120e3), 'depasse'); assert.equal(M.restant(m, T + 120e3), 0); assert.equal(M.etat(m, T + 60e3 + 700e3), 'oublie');
});
test('barre de progression bornée', () => { const m = M.demarrer(60, T); assert.equal(M.part(m, T), 1); assert.equal(M.part(m, T + 30e3), .5); assert.equal(M.part(m, T + 99e3), 0); });

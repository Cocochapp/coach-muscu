import test from 'node:test'; import assert from 'node:assert/strict';
import { baisser, ajouterAide, conseiller, palierDefaut, semaineProgramme, nbSeries } from '../docs/js/logique/progression.js';
import { SEANCES } from '../docs/js/data/programme.js';

const ex = { series: 3, min: 8, max: 12, palier: 2.5 };
const h = (w, reps, semaine = 5) => ({ semaine, series: reps.map(r => ({ w, r })) });
const c = (o) => conseiller({ nom: 'Leg curl assis', ex, semaine: 5, historique: [], ...o });

// [charge, palier, résultat, charge gardée ?]
const CAS = [
  [5, 2.5, 5, true], [5, 2, 4, false], [5, 1.25, 5, true], [5, 1, 4, false], [5, 5, 5, true],
  [8, 2, 8, true], [8, 2.5, 7.5, false], [8, 1, 7, false],
  [10, 2, 8, false], [10, 2.5, 10, true], [10, 1.25, 8.75, false], [10, 5, 10, true], [10, 1, 9, false],
  [12, 2, 10, false], [12, 2.5, 10, false], [12, 1, 11, false],
  [20, 2, 18, false], [20, 2.5, 17.5, false], [20, 5, 20, true],
  [40, 2, 36, false], [40, 2.5, 35, false], [40, 5, 35, false],
];
for (const [kg, pas, attendu, garde] of CAS) test(`-10 % : ${kg} kg, palier ${pas} → ${attendu} kg`, () => assert.deepEqual(baisser(kg, pas), { charge: attendu, garde }));
test('la baisse ne dépasse jamais 20 % et ne remonte jamais', () => {
  for (const pas of [.5, 1, 1.25, 2, 2.5, 4.5, 5, 10]) for (let kg = .5; kg <= 200; kg += .5) {
    const r = baisser(kg, pas); assert.ok(r.charge <= kg && r.charge >= kg * .8 - 1e-6, `${kg}/${pas}`); assert.equal(r.garde, r.charge === kg);
  }
});
for (const aide of [5, 8, 10, 12, 20, 40]) test(`assisté : ${aide} kg d’aide → plus d’aide`, () => {
  for (const pas of [2.5, 5]) {
    const r = ajouterAide(aide, pas, 70), baisse = (r.charge - aide) / (70 - aide);
    assert.ok(r.charge > aide && !r.garde); assert.ok(baisse <= .2 + 1e-9, String(baisse));
  }
});
test('assisté : valeurs exactes avec un palier de 5 kg', () => {
  assert.deepEqual([5, 10, 20, 40].map(a => ajouterAide(a, 5, 70).charge), [10, 15, 25, 45]);
  assert.deepEqual(ajouterAide(20, 5, null), { charge: 25, garde: false });
  assert.deepEqual(ajouterAide(60, 5, 70), { charge: 60, garde: true }, 'plus de 20 % de la charge soulevée : aide gardée');
});
test('toutes les séries en haut : on augmente', () => assert.equal(c({ historique: [h(40, [12, 12, 12])] }).charge, 42.5));
test('une seule série en haut ne suffit pas', () => { const r = c({ historique: [h(40, [12, 12, 11])] }); assert.equal(r.charge, 40); assert.equal(r.reps, 12); });
test('sous la fourchette : une séance ne change rien, deux de suite allègent', () => {
  const u = c({ historique: [h(40, [9, 8, 7])] }); assert.equal(u.charge, 40); assert.equal(u.mot, 'Garde'); assert.deepEqual(u.cibles, [9, 8, 8]);
  assert.equal(c({ historique: [h(40, [9, 8, 7]), h(40, [9, 9, 9])] }).charge, 40);
  const d = c({ historique: [h(40, [9, 8, 7]), h(40, [8, 7, 7])] }); assert.equal(d.charge, 35); assert.equal(d.mot, 'Allège'); assert.match(d.raison, /Deux séances de suite/);
});
test('sous la fourchette au plus petit palier : jamais 0 kg', () => assert.equal(c({ historique: [h(2.5, [6, 6, 6]), h(2.5, [6, 6, 6])] }).charge, 2.5));
test('3 séances sans progrès : -10 %', () => { const r = c({ historique: [h(40, [9, 9, 9]), h(40, [9, 9, 9]), h(40, [10, 9, 9])] }); assert.equal(r.charge, 35); assert.equal(r.reps, 8); });
test('3 séances sans progrès, palier trop grand : charge gardée, bas de fourchette', () => {
  const r = c({ palier: 5, historique: [h(10, [9, 9, 9]), h(10, [9, 9, 9]), h(10, [9, 9, 9])] });
  assert.equal(r.charge, 10); assert.equal(r.reps, 8); assert.match(r.raison, /garde la charge/);
});
test('2 séances égales, ou un progrès : pas de baisse', () => {
  assert.equal(c({ historique: [h(40, [9, 9, 9]), h(40, [9, 9, 9])] }).charge, 40);
  assert.equal(c({ historique: [h(40, [10, 9, 9]), h(40, [9, 9, 9]), h(40, [9, 9, 9])] }).charge, 40);
});
test('semaine 7 : -10 %, ou charge gardée si le palier est trop grand', () => {
  assert.equal(c({ semaine: 7, historique: [h(40, [12, 12, 12])] }).charge, 35);
  const r = c({ semaine: 7, palier: 5, historique: [h(10, [12, 12, 12])] }); assert.equal(r.charge, 10); assert.match(r.raison, /4 à 5 reps/);
});
test('la semaine légère ne sert pas de référence ensuite', () => assert.equal(c({ semaine: 8, historique: [h(35, [8, 8], 7), h(40, [12, 12, 12])] }).charge, 42.5));
test('assisté : la logique est inversée', () => {
  const a = o => c({ nom: 'Tractions assistées', ex: { series: 4, min: 6, max: 10, palier: 5 }, poidsCorps: 70, ...o });
  const haut = h(30, [10, 10, 10, 10]); assert.equal(a({ historique: [haut] }).charge, 30, 'palier de 12 % : une séance pour confirmer'); assert.equal(a({ historique: [haut, haut] }).charge, 25); assert.equal(a({ historique: [h(20, [10, 10, 10, 10])] }).charge, 15);
  assert.equal(a({ historique: [h(30, [6, 5, 5, 5]), h(30, [6, 5, 5, 5])] }).charge, 35);
  assert.equal(a({ historique: [h(3, [10, 10])] }).charge, 0);
  assert.match(a({ historique: [h(0, [10, 10])] }).raison, /plus besoin/);
  assert.equal(a({ semaine: 7, historique: [h(30, [8, 8])] }).charge, 35);
  assert.equal(a({ historique: [h(30, [7, 7]), h(30, [7, 7]), h(30, [7, 7])] }).charge, 35);
});
test('poids du corps : aucune charge', () => { const r = c({ nom: 'Relevé de genoux suspendu', historique: [h(0, [10, 9, 9])] }); assert.equal(r.charge, null); assert.deepEqual(r.cibles, [11, 10, 10]); });
test('première fois : pas de charge inventée', () => { const r = c({}); assert.equal(r.charge, null); assert.equal(r.reps, 8); });
test('paliers par défaut', () => {
  const p = SEANCES.p1.exercices[0];
  assert.deepEqual([palierDefaut(p.nom, p), palierDefaut(p.alternative, p), palierDefaut('Dips assistés', p)], [2.5, 2, 5]);
});
test('semaines 1 à 12, puis reprise à 4', () => {
  const s = n => semaineProgramme('2026-01-05', new Date(Date.UTC(2026, 0, 5 + 7 * (n - 1), 12)).toISOString().slice(0, 10));
  assert.deepEqual([1, 7, 12, 13, 21, 22].map(s), [1, 7, 12, 4, 12, 4]);
  assert.deepEqual([1, 2, 5, 7].map(x => nbSeries(4, x)), [2, 3, 4, 2]);
});

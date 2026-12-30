import test from 'node:test'; import assert from 'node:assert/strict';
import { SEANCES } from '../docs/js/data/programme.js';
import { SEANCES_V1, RETIRES } from '../docs/js/data/ancien.js';
import { FICHES } from '../docs/js/data/fiches.js';
import { TECHNIQUE } from '../docs/js/data/technique.js';
import { applique, connu, dureeEstimee, musclesProgramme, prescription, propose, relire, relireProgramme, totalProgramme } from '../docs/js/logique/programme.js';
import { nbSeries } from '../docs/js/logique/progression.js';
import { exporter, lire } from '../docs/js/logique/sauvegarde.js';
const l = id => SEANCES[id].exercices.map(e => `${e.nom} ${e.series}x${e.min}-${e.max}`);
test('le programme est exactement celui demandé', () => {
  assert.deepEqual(l('p1'), ['Développé incliné machine 4x8-10', 'Développé couché haltères 3x8-12', 'Élévation latérale poulie 4x12-15', 'Extension triceps au-dessus de la tête, poulie 4x10-12', 'Relevé de genoux suspendu 3x10-15']);
  assert.deepEqual(l('u1'), ['Tirage vertical prise neutre 4x8-10', 'Rowing appui poitrine 3x8-12', 'Pull-over poulie haute 3x12-15', 'Face pull 3x15-20', 'Curl poulie basse 3x10-12']);
  assert.deepEqual(l('l'), ['Hack squat 4x8-10', 'Soulevé de terre roumain haltères 3x8-10', 'Leg curl assis 3x10-15', 'Leg extension 3x12-15', 'Mollets debout 4x10-15']);
  assert.deepEqual(l('p2'), ['Développé épaules haltères 3x8-10', 'Développé incliné haltères 3x8-12', 'Élévation latérale machine 4x12-15', 'Extension triceps corde 4x10-12', 'Crunch poulie haute 3x12-15']);
  assert.deepEqual(l('u2'), ['Tractions assistées 4x6-10', 'Rowing assis poulie 3x8-12', 'Reverse pec deck 3x12-15', 'Curl incliné haltères 3x10-12', 'Leg extension 3x12-15']);
  assert.deepEqual(Object.values(SEANCES).map(s => s.exercices.reduce((t, e) => t + e.series, 0)), [18, 16, 17, 17, 16]); assert.equal(totalProgramme(SEANCES), 84);
  assert.equal(new Set(Object.values(SEANCES).flatMap(s => s.exercices.map(e => e.nom))).size, 24);
});
test('reprise : 2 séries, puis 3 au plus, puis tout ; semaine 7 allégée', () => {
  for (const s of Object.values(SEANCES)) for (const e of s.exercices) assert.deepEqual([1, 2, 3, 7].map(w => nbSeries(e.series, w)), [2, 3, e.series, 2], e.nom);
  assert.equal(nbSeries(1, 1), 1);
});
test('les alternatives ne changent pas, sauf la leg extension', () => {
  const v1 = Object.fromEntries(Object.values(SEANCES_V1).flatMap(s => s.exercices.map(e => [e.nom, e.alternative])));
  for (const s of Object.values(SEANCES)) for (const e of s.exercices) assert.equal(e.alternative, e.nom === 'Leg extension' ? 'Presse à cuisses' : v1[e.nom]);
  for (const id of ['l', 'u2']) { const e = SEANCES[id].exercices.find(x => x.nom === 'Leg extension'), a = applique(e, 'Presse à cuisses'); assert.deepEqual([a.series, a.min, a.max], [3, 10, 15]); assert.equal(applique(e, e.nom).min, 12); }
});
test('les exercices abandonnés ne sont jamais proposés', () => {
  for (const n of Object.keys(RETIRES)) { assert.ok(!FICHES[n] && !TECHNIQUE[n] && !propose(n) && connu(n)); assert.equal(relire({ ...prescription('Hack squat'), nom: n }), null); }
  for (const p of [SEANCES, SEANCES_V1]) for (const s of Object.values(p)) for (const e of s.exercices) assert.ok(!RETIRES[e.alternative], e.nom);
  for (const n of Object.keys(FICHES)) { const e = prescription(n); assert.deepEqual(relire(e), e, n); assert.ok(!RETIRES[e.alternative]); assert.notEqual(e.alternative, n); }
  for (const n of ['Écarté poulie basse vers le haut', 'Développé épaules machine', 'Curl marteau', 'Développé couché prise serrée', 'Extension triceps haltère au-dessus de la tête']) assert.ok(FICHES[n], n);
});
test('durée estimée et séries par muscle', () => {
  assert.equal(dureeEstimee(SEANCES.p1.exercices), Math.round((480 + 18 * 45 + 4 * 150 + 3 * 120 + 4 * 60 + 4 * 60 + 2 * 60 + 4 * 60) / 60));
  for (const s of Object.values(SEANCES)) { const d = dureeEstimee(s.exercices); assert.ok(d >= 40 && d <= 65, s.nom + ' ' + d); assert.ok(dureeEstimee(s.exercices, 1) < d); }
  const m = musclesProgramme(SEANCES); assert.equal(m.cote, 9.5) /* 8 directes, 1,5 par le développé épaules haltères */; assert.equal(m.quadriceps, 10); assert.equal(m.mollets, 5.5) /* 4 directes, 1,5 par le leg curl */; assert.equal(m.pecs, 10);
});
test('programme modifié : gardé dans la sauvegarde, abîmé ignoré', () => {
  const p1 = [prescription('Curl marteau'), { ...prescription('Hack squat'), series: 5 }];
  const lu = lire(exporter({ cfg: { plan: ['p1', '', '', '', '', '', ''], prog: { p1, l: [{ nom: 'Hip thrust' }], u1: [], zz: p1 }, t: 5 } })).donnees.cfg;
  assert.deepEqual(lu.prog, { p1 }); assert.deepEqual(relireProgramme({ p1: [p1[0], p1[0]] }), {});
  for (const x of [{ series: 0 }, { min: 9, max: 8 }, { repos: 5 }, { palier: 0 }, { series: 2.5 }]) assert.equal(relire({ ...prescription('Hack squat'), ...x }), null);
});
test('sauvegardes : anciennes séances lues avec l’ancien programme, nouvelles avec le leur', () => {
  const y = { w: 60, r: 10, ok: 1 }, vieux = { d: '2026-01-07', id: 'l', wk: 3, done: 1, ex: SEANCES_V1.l.exercices.map((e, i) => ({ n: i === 4 ? 'Split squat haltères' : e.nom, s: [y] })) };
  const neuf = { d: '2026-01-14', id: 'l', wk: 4, ex: SEANCES.l.exercices.map(e => ({ n: e.nom, s: [y], p: e })) };
  const { donnees } = lire(exporter({ 's-2026-01-07-l': { ...vieux, t: 1 }, 's-2026-01-14-l': { ...neuf, t: 1 } }));
  assert.deepEqual(donnees['s-2026-01-07-l'].ex, vieux.ex); assert.deepEqual(donnees['s-2026-01-14-l'].ex, neuf.ex);
});

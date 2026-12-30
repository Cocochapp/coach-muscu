import test from 'node:test'; import assert from 'node:assert/strict';
import { SEANCES_V1, RETIRES } from '../docs/js/data/ancien.js';
import { SEANCES, SEMAINES, POIDS_DU_CORPS, ASSISTES } from '../docs/js/data/programme.js';
import { TECHNIQUE } from '../docs/js/data/technique.js';
import { FICHES, MUSCLES } from '../docs/js/data/fiches.js';
import { ALIMENTS, FECULENTS } from '../docs/js/data/aliments.js';
import { PLATS, PAR_ID, MENUS } from '../docs/js/data/plats.js';
import { basePresente, lireBase } from '../outils/lire-base.mjs';

test('les données sont identiques à l’ancienne version', { skip: !basePresente() && 'ancienne version absente (normal hors du PC d’origine)' }, () => {
  const b = lireBase();
  assert.deepEqual(Object.fromEntries(Object.entries(SEANCES_V1).map(([k, s]) => [k, [s.nom, s.but, s.exercices.map(e => [e.nom, e.series, e.min, e.max, e.repos, e.palier])]])), Object.fromEntries(Object.entries(b.P).map(([k, [n, but, l]]) => [k, [n, but, l.map(([nom, , ...r]) => [nom, ...r])]])));
  const repos = Object.fromEntries(Object.values(b.P).flatMap(s => s[2].map(e => [e[0], e[5]])));
  for (const s of Object.values(SEANCES)) for (const e of s.exercices) assert.equal(e.repos, repos[e.nom], 'repos inchangé : ' + e.nom);
  for (const n of [...Object.keys(RETIRES), 'Presse à cuisses']) { delete b.T[n]; }
  assert.deepEqual(Object.fromEntries(Object.entries(TECHNIQUE).filter(([k]) => k !== 'Presse à cuisses').map(([k, t]) => [k, [...t.consignes, t.erreur].join('|')])), b.T);
  assert.deepEqual(Object.fromEntries(Object.entries(ALIMENTS).map(([k, a]) => [k, [a.nom, a.kcal, a.prot, a.gluc, a.lip, a.piece, a.rayon]])), b.F);
  assert.deepEqual(SEMAINES.map(s => [s.de, s.a, s.texte]), b.PH);
  assert.deepEqual([POIDS_DU_CORPS, ASSISTES, FECULENTS], [b.BW, b.AS, b.ST]);
  assert.deepEqual(MENUS.map(j => j.map(id => [PAR_ID[id].nom, PAR_ID[id].ing])), b.M);
});
test('chaque exercice a une fiche complète', () => {
  const noms = new Set([SEANCES, SEANCES_V1].flatMap(p => Object.values(p).flatMap(s => s.exercices.flatMap(e => [e.nom, e.alternative]))).filter(n => n && !RETIRES[n]));
  assert.equal(noms.size, 43);
  for (const n of noms) {
    assert.equal(TECHNIQUE[n].consignes.length, 3, n); assert.ok(TECHNIQUE[n].erreur, n);
    const f = FICHES[n]; assert.ok(f?.reglage && f.respiration && f.sentir && f.principaux.length, n);
    for (const m of [...f.principaux, ...f.secondaires]) assert.ok(MUSCLES[m], `${n} : ${m}`);
  }
  assert.equal(Object.keys(FICHES).length, 43);
});
test('au moins 30 plats complets, sans poisson, avec des aliments connus', () => {
  assert.ok(PLATS.length >= 30); assert.equal(Object.keys(PAR_ID).length, PLATS.length);
  for (const p of PLATS) {
    assert.ok(p.etapes.length >= 2 && p.minutes > 0 && p.moments.length, p.nom);
    for (const k of Object.keys(p.ing)) assert.ok(ALIMENTS[k], `${p.nom} : ${k}`);
    assert.doesNotMatch(p.nom + p.etapes, /thon|saumon|poisson|cabillaud/i);
  }
  for (const m of [0, 1, 2, 3]) assert.ok(PLATS.filter(p => p.moments.includes(m)).length >= 7);
});

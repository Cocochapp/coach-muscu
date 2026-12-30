import test from 'node:test'; import assert from 'node:assert/strict';
import { PLATS } from '../docs/js/data/plats.js'; import { RECETTES } from '../docs/js/data/recettes.js'; import { ALIMENTS } from '../docs/js/data/aliments.js';
import { lire } from '../docs/js/logique/sauvegarde.js'; import { SEANCES } from '../docs/js/data/programme.js';
const CLES = t => [...t.matchAll(/\{(\w+)(?:\*[\d.]+)?\}/g)].map(m => m[1]);
test('chaque plat a sa recette, et chaque recette a son plat', () => assert.deepEqual(Object.keys(RECETTES).sort(), PLATS.map(p => p.id).sort()));
for (const p of PLATS) test('recette : ' + p.nom, () => {
  const e = RECETTES[p.id], vus = new Set(); assert.ok(e.length >= 2);
  for (const z of e) {
    for (const k of [...z.ing, ...CLES(z.texte), ...CLES(z.repere)]) { assert.ok(p.ing[k], `${k} absent du plat`); vus.add(k); }
    assert.ok(z.texte.length > 15 && z.texte.length < 260, z.texte); assert.ok(z.ing.length, 'aucun ingrédient montré'); assert.ok(z.min >= 0 && z.min <= 60);
    if (z.min) assert.ok(z.nom, 'minuteur sans nom');
    const cuit = /min|dore|cuis|chauffe/i.test(z.texte) && z.min; if (cuit) assert.ok(z.repere, 'cuisson sans repère visuel : ' + z.texte);
  }
  assert.deepEqual(Object.keys(p.ing).filter(k => !vus.has(k)), [], 'ingrédient jamais utilisé');
  const t = e.map(z => z.texte + ' ' + z.repere).join(' ');
  if (p.ing.poulet || p.ing.dinde) assert.match(t, /75 °C à cœur/); if (p.ing.boeuf) assert.match(t, /70 °C à cœur/);
  // Aucun nombre d'œufs faux : il est écrit dans le texte.
  if (p.ing.oeuf) assert.match(t, new RegExp(`(^|\\D)${p.ing.oeuf / ALIMENTS.oeuf.piece} œufs?`));
});
test('légumes permis seulement, pas de poisson', () => { const t = JSON.stringify(RECETTES) + JSON.stringify(ALIMENTS); assert.doesNotMatch(t, /oignon|poivron|courgette|brocoli|champignon|épinard|haricot|petits? pois|aubergine|poireau|chou|avocat|thon|saumon|poisson(?! )/i); });
test('la sauvegarde garde la saisie laissée en cours, et jette une saisie abîmée', () => {
  const x = SEANCES.p1.exercices.map(e => ({ n: e.nom, p: e, s: [] })); x[1].b = { j: 0, w: 22, r: 9 }; x[2].b = { j: 'a', w: 1 };
  const r = lire(JSON.stringify({ R: { 's-2026-12-01-p1': { d: '2026-12-01', id: 'p1', wk: 2, ex: x, cours: { i: 1 }, t: 5 } } })).donnees['s-2026-12-01-p1'];
  assert.deepEqual(r.ex[1].b, { j: 0, w: 22, r: 9 }); assert.equal(r.ex[2].b, undefined); assert.deepEqual(r.cours, { i: 1 });
});

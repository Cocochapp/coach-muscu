import test from 'node:test'; import assert from 'node:assert/strict';
import { ajuster, journee, estFixe, quantite, courses, platsDuJour, OBJECTIF_MIN, OBJECTIF_MAX } from '../docs/js/logique/calories.js';
import { MENUS, PLATS, PAR_ID } from '../docs/js/data/plats.js';
import { ALIMENTS } from '../docs/js/data/aliments.js';
const ecart = (ids, o) => Math.abs(journee(ids, o).total.kcal / o - 1);

test('chaque journée atteint tous les objectifs de 2700 à 3600 à 5 % près', () => {
  let pire = 0;
  for (const m of MENUS) for (let o = OBJECTIF_MIN; o <= OBJECTIF_MAX; o += 10) { const e = ecart(m, o); pire = Math.max(pire, e); assert.ok(e <= .05, `${m} ${o} ${e}`); }
  console.log(`menus : pire écart ${(pire * 100).toFixed(2)} %`);
});
test('toutes les combinaisons de plats restent à 5 % près', () => {
  const l = [0, 1, 2, 3].map(m => PLATS.filter(p => p.moments.includes(m)).map(p => p.id)); let pire = 0, n = 0, rate = [];
  for (const a of l[0]) for (const b of l[1]) for (const c of l[2]) for (const d of l[3]) for (const o of [2700, 2850, 3000, 3150, 3300, 3450, 3600]) {
    const e = ecart([a, b, c, d], o); n++; if (e > pire) pire = e; if (e > .05) rate.push([a, b, c, d, o, e.toFixed(3)]);
  }
  console.log(`${n} journées : pire écart ${(pire * 100).toFixed(2)} %, hors marge ${rate.length}`, rate.slice(0, 4));
  assert.equal(rate.length, 0);
});
test('viande, œufs, légumes et fruits ne bougent jamais', () => {
  for (const m of MENUS) for (const o of [2700, 3600]) ajuster(m, o).forEach((l, i) => { for (const [k, g] of l) if (estFixe(k)) assert.equal(g, PAR_ID[m[i]].ing[k]); });
  for (const [k, a] of Object.entries(ALIMENTS)) if (a.rayon === 'Viande' || k === 'oeuf') assert.ok(estFixe(k), k);
});
test('à 3000 kcal, seuls les féculents changent, comme avant', () => {
  for (const m of MENUS) ajuster(m, 3000).forEach((l, i) => { for (const [k, g] of l) if (!['pdt', 'riz', 'pates'].includes(k)) assert.equal(g, PAR_ID[m[i]].ing[k]); });
});
test('calcul direct depuis les ingrédients', () => { const t = journee(['shake', 'shake', 'shake', 'shake'], 2700).repas[0].total; assert.ok(t.kcal > 0); assert.equal(Math.round(ALIMENTS.lait.kcal * 3.5), 161); });
test('quantités lisibles', () => assert.deepEqual([quantite('pain', 100), quantite('pain', 40), quantite('oeuf', 165), quantite('lait', 350), quantite('pdt', 1500, true), quantite('pain', 20)], ['2 ½ tranches', '1 tranche', '3', '350 ml', '1,5 kg', '½ tranche']));
test('courses = somme des 7 jours, plats remplacés compris', () => {
  const j = MENUS.map(m => journee(m, 3000)), l = courses(j); assert.equal(l.oeuf, 110 * 4 + 165 * 3 + 165);
  assert.equal(platsDuJour('2026-01-05', { 1: 'gratin', 2: 'inconnu' }).join(), 'porridge,gratin,bol-fb,bolognaise');
});

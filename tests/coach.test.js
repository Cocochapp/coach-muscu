// Le coach : charges, propositions, annulation, sauvegarde. Puis les six profils simulés sur 12 semaines.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { conseiller, passe, semaineSuivie, debutEffectif, phrase, unite } from '../docs/js/logique/progression.js';
import { analyser, appliquer, annuler, avisCalories, kcalPossible, messageRepas, niveauDouleur, gele, relireAjustement, alterner } from '../docs/js/logique/coach.js';
import { lire, exporter } from '../docs/js/logique/sauvegarde.js';
import { SEANCES } from '../docs/js/data/programme.js'; import { FICHES } from '../docs/js/data/fiches.js';
import { PROGRAMME as P, CALORIES as K, SOLLICITE } from '../docs/js/data/regles.js';
import { musclesProgramme, muscles } from '../docs/js/logique/programme.js'; import { decaler, ecart } from '../docs/js/logique/dates.js';
import { PROFILS, simuler, rapport } from './simulation/simuler.mjs'; import { exemple } from '../outils/exemple.mjs';
import { mangeRecent } from '../docs/js/logique/bilan.js'; import { volume } from '../docs/js/logique/suivi.js'; import { journee, platsDuJour } from '../docs/js/logique/calories.js'; import { compter } from '../docs/js/logique/sauvegarde.js';

const ex = { series: 3, min: 8, max: 12, palier: 2.5 }, h = (w, reps, o = {}) => ({ semaine: 5, series: reps.map(r => ({ w, r })), ...o }), c = o => conseiller({ nom: 'Leg curl assis', ex, semaine: 5, historique: [], ...o });
test('haut de fourchette : monte avec 1 rep en réserve ou sans réponse, garde une fois à 0', () => {
  for (const reserve of [undefined, 1, 3, 5]) assert.equal(c({ historique: [h(40, [12, 12, 12], { reserve })] }).mot, 'Monte');
  const z = c({ historique: [h(40, [12, 12, 12], { reserve: 0 })] }); assert.equal(z.charge, 40); assert.equal(z.mot, 'Garde');
  assert.equal(c({ historique: [h(40, [12, 12, 12], { reserve: 0 }), h(40, [12, 12, 12], { reserve: 0 })] }).charge, 42.5, 'une séance de plus, pas davantage');
});
test('5 ou plus en réserve, ou fourchette largement dépassée : un seul palier', () => {
  assert.equal(c({ historique: [h(40, [9, 9, 9], { reserve: 5 })] }).charge, 42.5); assert.equal(c({ historique: [h(40, [18, 17, 16])] }).charge, 42.5);
  assert.equal(c({ historique: [h(40, [9, 9, 7], { reserve: 5 })] }).charge, 40, 'jamais sous la fourchette');
  for (const semaine of [1, 2, 3]) assert.equal(c({ semaine, historique: [h(40, [20, 20], { reserve: 5 })] }).charge, 42.5);
});
test('dans la fourchette : une rep de plus en tout, série par série', () => { const r = c({ historique: [h(40, [10, 9, 9])] }); assert.equal(r.charge, 40); assert.deepEqual(r.cibles, [10, 10, 9]); assert.deepEqual(c({ n: 4, historique: [h(40, [9, 9])] }).cibles, [9, 9, 9, 9].map((x, i) => i ? x : 10)); });
test('pause : 10 à 20 jours, environ 10 % ; au-delà, comme en semaine 1', () => {
  const a = j => c({ jour: decaler('2026-03-01', j), historique: [h(40, [10, 10, 10], { d: '2026-03-01' })] });
  assert.deepEqual([7, 9].map(j => a(j).charge), [40, 40]); assert.deepEqual([10, 20].map(j => a(j).charge), [35, 35]); assert.equal(a(21).charge, 32.5); assert.match(a(30).raison, /30 jours/); assert.equal(a(30).mot, 'Allège');
  const t = conseiller({ nom: 'Tractions assistées', ex: { series: 4, min: 6, max: 10, palier: 5 }, semaine: 5, poidsCorps: 75, jour: '2026-04-01', historique: [h(25, [8, 8], { d: '2026-03-01' })] }); assert.ok(t.charge > 25, 'assisté : plus d’aide après une pause');
});
test('douleur légère : pas d’augmentation', () => assert.equal(c({ gel: true, historique: [h(40, [12, 12, 12])] }).charge, 40));
test('stagnation avec 3 reps en réserve : pas de baisse', () => { const l = [h(40, [9, 9, 9], { reserve: 3 }), h(40, [9, 9, 9]), h(40, [9, 9, 9])]; assert.equal(c({ historique: l }).charge, 40); });
test('exercice fait deux fois par semaine : comparé à la même séance', () => {
  const s = (d, id, w) => ({ cle: d + id, d, id, wk: 5, ex: [{ n: 'Leg extension', s: [{ w, r: 10, ok: 1 }] }] }), l = [s('2026-03-04', 'l', 50), s('2026-03-07', 'u2', 40)];
  assert.equal(passe(l, 'Leg extension', { id: 'l', avant: '2026-03-11' }).historique[0].series[0].w, 50); assert.equal(passe(l, 'Leg extension', { id: 'u2', avant: '2026-03-14' }).historique[0].series[0].w, 40);
  assert.equal(passe(l, 'Leg extension', { id: 'l', avant: '2026-03-11' }).dernierJour, '2026-03-07');
});
test('longue pause : le programme repart en semaine 1 ; semaine allégée : une seule à la suite', () => {
  assert.equal(debutEffectif('2026-01-05', ['2026-01-05', '2026-01-12', '2026-03-02'], '2026-03-04'), '2026-03-02'); assert.equal(debutEffectif('2026-01-05', ['2026-01-05'], '2026-01-20'), '2026-01-05');
  const dates = Array.from({ length: 12 }, (_, i) => decaler('2026-01-05', 7 * i)); assert.equal(semaineSuivie({ debut: '2026-01-05', dates, allegees: ['2026-02-09'], jour: '2026-02-10' }), 7); assert.equal(semaineSuivie({ debut: '2026-01-05', dates, allegees: ['2026-02-09'], jour: '2026-02-17' }), 8);
});
const plein = () => ({ kcal: 3000, repas: 4 }), pese = k => Array.from({ length: 8 }, (_, i) => ({ d: decaler('2026-03-01', 2 * i), v: 75 + k * 2 * i / 7 }));
test('calories : l’objectif ne monte que si tu le manges vraiment', () => {
  const a = (k, repas, kcal = 3150) => avisCalories({ pesees: pese(k), kcal, jour: '2026-03-15', repas }), r = (kcal, n = 4) => () => ({ kcal, repas: n });
  assert.ok(kcalPossible(a(.05, r(3150)))); assert.ok(kcalPossible(a(.05, r(3000))), '150 kcal d’écart : encore bon'); assert.ok(kcalPossible(a(.05, r(3400))), 'mange plus et ne prend pas : hausse justifiée');
  const d = a(.05, r(2870)); assert.equal(d.bloque, 'dessous'); assert.ok(!kcalPossible(d)); assert.match(messageRepas(d, 3150).replace(/\s/g, ' '), /^Tu manges environ 2 870 kcal pour un objectif de 3 150\. Atteins-le d’abord\. .*verre de lait et une banane, environ 220 kcal\.$/);
  const n = a(.05, r(3150, 3)); assert.equal(n.bloque, 'notes'); assert.ok(!kcalPossible(n)); assert.match(messageRepas(n, 3150), /seulement 7\d % de tes repas/);
  assert.equal(a(.05, j => ({ kcal: 3150, repas: +j.slice(8) % 5 ? 4 : 0 })).bloque, null, '80 % des repas : assez'); assert.equal(a(.05, () => ({ kcal: 0, repas: 0 })).bloque, 'notes', 'rien de noté');
  assert.equal(a(.25, r(2500)).bloque, null, 'bon rythme : aucune remarque');
});
test('calories : même logique pour une baisse', () => {
  const a = r => avisCalories({ pesees: pese(.6), kcal: 3000, jour: '2026-03-15', repas: () => ({ kcal: r, repas: 4 }) });
  assert.ok(kcalPossible(a(3000))); assert.equal(a(3000).nouveau, 2850); assert.equal(a(3300).bloque, 'dessus'); assert.match(messageRepas(a(3300), 3000), /Reviens d’abord/); assert.equal(a(2700).bloque, 'ecart'); assert.match(messageRepas(a(2700), 3000), /Note tout ce que tu manges/);
});
test('repas : une journée pas finie ne fait pas baisser la moyenne', () => { const m = mangeRecent(j => j === '2026-03-15' ? { kcal: 700, repas: 1 } : { kcal: 3000, repas: 4 }, '2026-03-15', 14); assert.equal(m.kcal, 3000); assert.equal(m.part, 1); });
test('données d’exemple : 2 870 mangées pour 3 150, donc pas de hausse', () => {
  const { R, dernier } = exemple(), kcal = R.cfg.kcal, repas = d => { const e = R['f-' + d]?.e || {}, l = journee(platsDuJour(d), kcal).repas.filter((_, i) => e[i]); return { kcal: l.reduce((t, x) => t + x.total.kcal, 0), repas: l.length }; }, pesees = Object.keys(R).filter(k => k.startsWith('w-')).sort().map(k => ({ d: k.slice(2), v: R[k].v })), last = Object.values(R).filter(v => v.type === 'kcal').map(v => v.d).sort().at(-1);
  const a = avisCalories({ pesees, kcal, jour: decaler(dernier, 6), dernier: last, repas }); assert.equal(kcal, 3150); assert.equal(a.sens, 1); assert.equal(a.bloque, 'dessous'); assert.ok(a.mange.kcal >= 2800 && a.mange.kcal < 3000, String(a.mange.kcal)); assert.ok(a.mange.part >= .8);
});
test('sans réponse « 5 ou plus », ces trois exercices restent à « Garde »', () => {
  for (const [id, nom, w, reps] of [['u1', 'Rowing appui poitrine', 45, [9, 9, 8]], ['l', 'Soulevé de terre roumain haltères', 44, [10, 9, 9]], ['l', 'Leg extension', 40, [14, 14, 13]]]) {
    const ex = SEANCES[id].exercices.find(x => x.nom === nom), f = reserve => conseiller({ nom, ex, semaine: 10, historique: [h(w, reps, { reserve })] });
    for (const r of [undefined, 0, 1, 3]) { assert.equal(f(r).mot, 'Garde', nom); assert.equal(f(r).charge, w); } const m = f(5); assert.equal(m.mot, 'Monte'); assert.match(phrase(m), /^Monte : il te restait 5 reps ou plus, donc /);
  }
});
test('« par haltère » partout, sauf avec un seul haltère', () => {
  const u = n => unite(n), y = { w: 20, r: 9 }; assert.equal(u('Développé couché haltères'), 'kg par haltère'); assert.equal(u('Curl marteau'), 'kg par haltère'); assert.equal(u('Extension triceps haltère au-dessus de la tête'), 'kg'); assert.equal(u('Pull-over haltère'), 'kg'); assert.equal(u('Tractions assistées'), 'kg d’aide'); assert.equal(u('Hack squat'), 'kg');
  const m = n => conseiller({ nom: n, ex: { ...ex, palier: 2 }, semaine: 5, historique: [h(20, [12, 12, 12])] }); assert.match(m('Développé couché haltères').raison, /2 kg de plus par haltère/); assert.doesNotMatch(m('Pull-over haltère').raison, /par haltère/);
  const v = n => volume({ ex: [{ n, s: [{ ...y, ok: 1 }] }] }); assert.equal(v('Développé couché haltères'), 360); assert.equal(v('Extension triceps haltère au-dessus de la tête'), 180);
});
test('chaque « Monte » ou « Allège » a sa raison, sans double « : »', () => { for (const { r } of tous) for (const e of r.etapes) for (const x of e.conseils) if (x.prevu.mot) { const t = phrase(x.prevu); assert.match(t, /^(Monte|Garde|Allège) : \S.{12,}\.$/); assert.equal(t.split(' : ').length, 2, t); } });
test('calories : assez de pesées, un ajustement toutes les deux semaines, entre 2700 et 3600', () => {
  const p = (k, n = 8) => Array.from({ length: n }, (_, i) => ({ d: decaler('2026-03-01', 2 * i), v: 75 + k * 2 * i / 7 })), a = (k, o = {}) => avisCalories({ pesees: p(k), kcal: 3000, jour: '2026-03-15', repas: plein, ...o });
  assert.equal(a(.05).nouveau, 3150); assert.equal(a(.25).sens, 0); assert.equal(a(.6).nouveau, 2850); assert.equal(avisCalories({ pesees: p(.05, 3), kcal: 3000, jour: '2026-03-15', repas: plein }), null);
  assert.ok(a(.05, { kcal: 3600 }).limite); assert.ok(a(.6, { kcal: 2700 }).limite); assert.ok(a(.05, { dernier: '2026-03-05' }).attente);
  assert.ok(avisCalories({ pesees: [0, 3, 6, 9, 12].map((j, i) => ({ d: decaler('2026-03-01', j), v: 75 + (i % 2 ? .9 : -.9) })), kcal: 3000, jour: '2026-03-14', repas: plein }).flou, 'pesées trop irrégulières : aucune conclusion');
});
test('douleur : les seuils', () => {
  assert.equal(niveauDouleur({ z: 'genou', n: 3 }), 1); assert.equal(niveauDouleur({ z: 'genou', n: 4 }), 2); assert.equal(niveauDouleur({ z: 'genou', n: 2 }, { z: 'genou', n: 1 }), 2); assert.equal(niveauDouleur({ z: 'dos', n: 1, v: 1 }), 2); assert.equal(niveauDouleur({ z: 'non' }), 0); assert.equal(niveauDouleur(null), 0);
  const r = l => l === '2026-03-02' ? { z: 'genou', n: 2 } : null; assert.equal(gele('Hack squat', '2026-03-11', r), true); assert.equal(gele('Pec deck', '2026-03-11', r), false); assert.equal(gele('Hack squat', '2026-03-25', r), false);
});
test('règles : chaque exercice nommé existe', () => { for (const l of Object.values(SOLLICITE)) for (const n of l) assert.ok(FICHES[n], n); });

/* ---------- appliquer, annuler ---------- */
const depart = () => ({ prog: Object.fromEntries(Object.entries(SEANCES).map(([id, s]) => [id, structuredClone(s.exercices)])), plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], alterne: 0, kcal: 3000, allegees: [] });
const toutes = Object.values(PROFILS).flatMap(p => simuler(p).etapes.flatMap(e => e.applique.filter(a => a.type !== 'retour').map(a => ({ a, avant: e.avant }))));
test('chaque proposition appliquée puis annulée rend l’état d’avant', () => { assert.ok(new Set(toutes.map(x => x.a.type)).size >= 6, [...new Set(toutes.map(x => x.a.type))].join()); for (const { a, avant } of toutes) { const s = structuredClone(avant), n = appliquer(avant, a); if (!n) continue; assert.notDeepEqual(n, avant, a.titre); assert.deepEqual(annuler(n, a), avant, a.titre); assert.deepEqual(avant, s, 'rien n’est modifié sur place'); } });
test('annuler refuse si le programme a changé depuis', () => { const e = depart(), x = e.prog.p1[0], a = { type: 'plus', id: 'p1', nom: x.nom, de: x.series, vers: x.series + 1 }, n = appliquer(e, a); n.prog.p1[0].series = 2; assert.equal(annuler(n, a), null); assert.equal(appliquer(n, a), null); });
test('ajustements : relus depuis une sauvegarde, abîmés refusés', () => {
  for (const { a } of toutes) { const { k, ...v } = a, R = { [`a-2026-03-08-01`]: { ...v, t: 5 } }, r = lire(exporter(R)).donnees; assert.deepEqual(r['a-2026-03-08-01'].cle, a.cle); assert.deepEqual(annuler(appliquer(depart(), a) || depart(), r['a-2026-03-08-01']), annuler(appliquer(depart(), a) || depart(), a)); }
  assert.equal(relireAjustement({ type: 'plus' }), null); assert.equal(relireAjustement({ ...toutes[0].a, type: 'toString' }), null); assert.ok(lire(JSON.stringify({ R: { 'a-2026-03-08-01': { del: 1, t: 6 } } })).donnees['a-2026-03-08-01'].del);
});
test('reps en réserve et réglages du coach dans la sauvegarde ; sans eux, rien n’est ajouté', () => {
  const p = SEANCES.p1.exercices, s = q => ({ d: '2026-03-02', id: 'p1', wk: 5, done: 1, t: 5, ex: p.map((e, i) => ({ n: e.nom, p: e, ...(i || q == null ? {} : { q }), s: [{ w: 40, r: 9, ok: 1 }] })) }), k = 's-2026-03-02-p1';
  for (const q of [0, 1, 3, 5]) assert.equal(lire(exporter({ [k]: s(q) })).donnees[k].ex[0].q, q); assert.ok(!('q' in lire(exporter({ [k]: s(9) })).donnees[k].ex[0])); assert.ok(!('q' in lire(exporter({ [k]: s() })).donnees[k].ex[0]));
  const g = lire(exporter({ cfg: { alterne: 1, allegees: ['2026-03-09', 'x'], t: 1 } })).donnees.cfg; assert.equal(g.alterne, 1); assert.deepEqual(g.allegees, ['2026-03-09']);
});
test('version à 4 séances : Push 2 et Pull 2 une semaine sur deux', () => { const p = ['p1', 'u1', 'l', '', 'p2', '', ''], a = alterner(p, '2026-03-02'), b = alterner(p, '2026-03-09'); assert.deepEqual([a[4], b[4]].sort(), ['p2', 'u2']); });

/* ---------- 12 semaines, 6 profils ---------- */
const tous = Object.entries(PROFILS).flatMap(([nom, p]) => [7, 21, 99].map(graine => ({ nom, graine, r: simuler(p, { graine }) }))), prop = (r, t) => r.etapes.flatMap(e => e.bilan.propositions.filter(a => a.type === t).map(a => ({ ...a, sem: e.sem, e })));
test('les limites tiennent pour tous les profils', () => { for (const { nom, r } of tous) {
  for (const e of r.etapes) {
    const n = t => e.bilan.propositions.filter(a => t.includes(a.type)).length, lu = nom + ' S' + e.sem;
    assert.ok(n(['plus']) <= P.AJOUTS_MAX, lu); assert.ok(n(['plus', 'moins', 'alternative']) <= P.REGLAGES_MAX, lu); if (e.wk < P.SEMAINE_MIN) assert.equal(n(['plus', 'moins', 'alternative', 'rythme']), 0, lu);
    if (n(['plus'])) { const r0 = e.ressenti; assert.ok(r0.e >= 3 && r0.z === 'non' && e.bilan.faites >= Math.ceil(e.bilan.prevues * .8), lu); const m = musclesProgramme(Object.fromEntries(Object.entries(e.etat.prog).filter(([id]) => e.etat.plan.includes(id)).map(([id, x]) => [id, { exercices: x }]))); for (const a of e.bilan.propositions.filter(a => a.type === 'plus')) for (const k of muscles(a.nom).principaux) assert.ok(m[k] <= P.SERIES_MUSCLE, lu + k); }
    for (const l of Object.values(e.etat.prog)) assert.ok(l.reduce((t, x) => t + x.series, 0) <= P.SERIES_SEANCE, lu); assert.ok(e.etat.kcal >= K.MIN && e.etat.kcal <= K.MAX, lu);
    for (const x of e.conseils) { const d = x.prevu.derniere; if (d && x.prevu.charge != null) { const w = Math.max(...d.map(y => y.w)); if (x.prevu.mot === 'Monte') assert.ok(Math.abs(x.prevu.charge - w) <= x.p.palier * 2 + 1e-9, lu + x.nom); } assert.ok(x.prevu.raison, lu); }
  }
  const k = prop(r, 'kcal').map(a => a.e.l0); k.forEach((d, i) => i && assert.ok(ecart(k[i - 1], d) >= 14, nom)); const a = prop(r, 'allegee').map(x => x.sem); a.forEach((x, i) => i && assert.ok(x - a[i - 1] > 1, nom));
} });
const de = nom => tous.filter(x => x.nom === nom).map(x => x.r);
test('progrès réguliers : pas de série ajoutée ni retirée en trop', () => { for (const r of de('Progrès réguliers')) { assert.ok(prop(r, 'moins').length + prop(r, 'alternative').length + prop(r, 'allegee').length === 0); assert.ok(prop(r, 'plus').length <= 2); } });
test('stagnation : une série, puis une alternative', () => { for (const r of de('Stagnation')) { assert.ok(prop(r, 'plus').length); assert.ok(prop(r, 'alternative').length); } });
test('fatigue : semaine allégée, jamais de série en plus', () => { for (const r of de('Fatigue')) { assert.ok(prop(r, 'allegee').length >= 1); assert.equal(prop(r, 'plus').length, 0); } });
test('séances manquées : version plus courte, aucune série en plus tant qu’il en manque', () => { for (const r of de('Séances manquées')) { assert.ok(prop(r, 'rythme').length); for (const a of prop(r, 'plus')) assert.ok(a.e.bilan.faites >= a.e.bilan.prevues * .8); } });
test('douleur : légère, on garde ; forte, on retire ; puis on reprend', () => { for (const r of de('Douleur')) { assert.equal(prop(r, 'retrait')[0].sem, 6); assert.ok(r.etapes[5].bilan.conseils.some(x => /médecin ou un kiné/.test(x))); assert.ok(prop(r, 'retour').length === 1); assert.ok(r.etat.prog.l.some(x => x.nom === 'Hack squat')); } });
test('longue pause : reprise plus légère, aucun reproche', () => { for (const r of de('Longue pause')) { const e = r.etapes[9]; assert.equal(e.wk, 1); assert.ok(e.conseils.filter(x => x.prevu.mot === 'Allège').length >= 15); assert.ok(e.conseils.every(x => x.prevu.mot !== 'Monte' || x.prevu.charge == null || ecart(x.d, e.l0) >= -6)); } });
test('moins de deux semaines : pas assez de recul', () => { for (const { r } of tous) assert.equal(r.etapes[0].bilan.decision, 'Pas encore assez de recul'); });
test('compter : séances avec une série faite, et pesées', () => assert.deepEqual(compter({ 's-2026-03-02-p1': { ex: [{ s: [{ ok: 1, r: 8 }] }] }, 's-2026-03-03-u1': { ex: [{ s: [] }] }, 's-2026-03-04-l': { del: 1 }, 'w-2026-03-02': { v: 75 }, 'w-2026-03-03': { del: 1 }, cfg: {} }), { seances: 1, pesees: 1 }));
test('aucune donnée d’exemple dans l’application', () => {
  const l = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.name === 'apercu' ? [] : x.isDirectory() ? l(d + '/' + x.name) : /\.(js|html|css|webmanifest)$/.test(x.name) ? [d + '/' + x.name] : []), R = exemple().R, racine = new URL('../docs', import.meta.url), chemin = decodeURIComponent(racine.pathname).replace(/^\/(\w:)/, '$1');
  const fichiers = l(chemin); assert.ok(fichiers.length > 60); for (const f of fichiers) { const t = fs.readFileSync(f, 'utf8'); assert.doesNotMatch(t, /coach-exemple|exemple\.js|apercu\/exemple/, f); for (const k of Object.keys(R).filter(k => k !== 'cfg')) assert.ok(!t.includes(`"${k}"`), f + k); }
  assert.match(fs.readFileSync(chemin + '/index.html', 'utf8'), /src="js\/coach\/app\.js"/); assert.doesNotMatch(fs.readFileSync(chemin + '/index.html', 'utf8'), /COACH_BASE/); assert.match(fs.readFileSync(chemin + '/precedente/index.html', 'utf8'), /COACH_BASE = 'coach';/);
});
test('aucun mot de reproche ni de diagnostic', () => { for (const { r } of tous) for (const e of r.etapes) { const t = JSON.stringify([e.bilan.decision, e.bilan.pourquoi, e.bilan.conseils, e.bilan.propositions.map(a => [a.titre, a.raison, a.detail]), e.conseils.map(x => x.prevu.raison)]); assert.ok(!/raté|manqué|dommage|tendinite|hernie|entorse|déchirure|lésion/i.test(t), t.match(/raté|manqué|dommage|tendinite/i)?.[0]); } });
test('analyser et conseiller ne modifient jamais l’historique', () => { const r = simuler(PROFILS.Fatigue), gel = x => { Object.freeze(x); for (const y of Object.values(x)) if (y && typeof y === 'object' && !Object.isFrozen(y)) gel(y); return x; }; gel(r.seances); const prog = Object.fromEntries(Object.entries(SEANCES).map(([id, s]) => [id, s])); assert.doesNotThrow(() => analyser({ l0: '2026-05-04', jour: '2026-05-10', seances: r.seances, programme: gel(structuredClone(prog)), planType: r.etat.plan, plan: () => ({ plan: r.etat.plan, ping: Array(7).fill(0) }), ping: () => 0, ressenti: () => ({ e: 4, z: 'non' }), pesees: r.pesees, repas: () => ({ kcal: 3000, repas: 4 }), kcal: 3000, alterne: 0, allegees: [], ajustements: [], semaine: () => 9, conseil: () => ({ mot: 'Garde' }) })); });
test('les anciennes séances sans réponse suivent les mêmes règles', () => { const r = simuler(PROFILS['Progrès réguliers']); for (const s of r.seances) for (const x of s.ex) delete x.q; const { historique } = passe(r.seances, 'Hack squat', { id: 'l', avant: '2026-12-31' }); assert.ok(historique.every(z => z.reserve === undefined)); assert.ok(conseiller({ nom: 'Hack squat', ex: SEANCES.l.exercices[0], semaine: 8, historique }).charge > 0); });
test('SIMULATIONS.md est à jour (sinon : npm run simuler)', () => assert.equal(fs.readFileSync(new URL('../SIMULATIONS.md', import.meta.url), 'utf8').replace(/\r/g, ''), rapport()));

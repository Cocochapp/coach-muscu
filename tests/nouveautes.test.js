import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { comparer, exercicesSemaine, moyenneRepas, relireRessenti } from '../docs/js/logique/bilan.js';
import { ETAPES, montee } from '../docs/js/logique/echauffement.js';
import { poidsAu, rappelPhotos, cadrer, photosValides } from '../docs/js/logique/photosCorps.js';
import { lire, exporter, fusionner } from '../docs/js/logique/sauvegarde.js';
import { ASSISTES, POIDS_DU_CORPS, SEANCES } from '../docs/js/data/programme.js';
const S = (d, w, r, wk = 5, n = 'Hack squat') => ({ d, wk, ex: [{ n, s: r.map(x => ({ w, r: x, ok: 1 })) }] }), L = '2026-03-09';
test('progrès, égalité, baisse', () => {
  const e = l => exercicesSemaine(l, L)[0];
  assert.equal(e([S('2026-03-02', 40, [8, 8]), S('2026-03-10', 45, [8, 8])]).etat, 'progres');
  assert.equal(e([S('2026-03-02', 40, [8, 8]), S('2026-03-10', 40, [8, 9])]).etat, 'progres');
  assert.equal(e([S('2026-03-02', 40, [8, 8]), S('2026-03-10', 40, [8, 8])]).etat, 'egal');
  assert.equal(e([S('2026-03-02', 40, [8, 8]), S('2026-03-10', 35, [12, 12])]).etat, 'recul');
  assert.equal(e([S('2026-03-10', 40, [8])]).etat, 'premiere');
});
test('exercice assisté : moins d’aide est un progrès', () => { const n = ASSISTES[0]; assert.equal(comparer(n, [{ w: 15, r: 6 }], [{ w: 20, r: 6 }]), 1); assert.equal(comparer(n, [{ w: 25, r: 9 }], [{ w: 20, r: 6 }]), -1); });
test('poids du corps : seules les reps comptent', () => { const n = POIDS_DU_CORPS[0]; assert.equal(comparer(n, [{ w: 0, r: 12 }], [{ w: 0, r: 11 }]), 1); });
test('stagnation : trois séances sans mieux faire, pas deux', () => {
  const l = [S('2026-02-23', 40, [8, 8]), S('2026-03-02', 40, [8, 8]), S('2026-03-10', 40, [8, 8])];
  assert.equal(exercicesSemaine(l, L)[0].stagne, true); assert.equal(exercicesSemaine(l.slice(1), L)[0].stagne, false);
  assert.equal(exercicesSemaine([S('2026-02-23', 35, [8, 8]), ...l.slice(1)], L)[0].stagne, false);
});
test('la semaine légère n’est ni une baisse, ni une référence', () => {
  assert.equal(exercicesSemaine([S('2026-03-02', 40, [8]), S('2026-03-10', 35, [8], 7)], L)[0].etat, 'leger');
  assert.equal(exercicesSemaine([S('2026-02-23', 40, [8]), S('2026-03-02', 35, [8], 7), S('2026-03-10', 40, [8], 8)], L)[0].etat, 'egal');
});
test('les séances d’après la semaine ne comptent pas', () => assert.equal(exercicesSemaine([S('2026-03-02', 40, [8]), S('2026-03-17', 50, [8])], L).length, 0));
test('moyenne des repas : seulement les jours notés', () => { assert.equal(moyenneRepas([{ kcal: 0, prot: 0, repas: 0 }]), null); assert.deepEqual(moyenneRepas([{ kcal: 3000, prot: 150, repas: 4 }, { kcal: 2000, prot: 100, repas: 3 }, { kcal: 0, prot: 0, repas: 0 }]), { jours: 2, repas: 7, kcal: 2500, prot: 125 }); });
test('échauffement : 5 minutes pour chaque séance', () => { for (const [k, l] of Object.entries(ETAPES)) assert.equal(l.reduce((t, e) => t + e.s, 0), 300, k); for (const id of Object.keys(SEANCES)) assert.ok(ETAPES[id[0]]); });
test('montée : 50 % × 8 puis 75 % × 4, au palier', () => {
  assert.deepEqual(montee({ nom: 'Hack squat', charge: 50, palier: 5 }).map(x => [x.kg, x.reps]), [[25, 8], [40, 4]]);
  assert.deepEqual(montee({ nom: 'Hack squat', charge: null, palier: 5 }).map(x => x.kg), [null, null]);
  assert.deepEqual(montee({ nom: 'Hack squat', charge: 5, palier: 5 }).map(x => x.kg), [null, null], 'jamais la charge entière en montée');
  assert.deepEqual(montee({ nom: POIDS_DU_CORPS[0], charge: null, palier: 5 }).map(x => x.kg), [null, null]);
});
test('montée assistée : plus d’aide, jamais moins', () => {
  assert.deepEqual(montee({ nom: ASSISTES[0], charge: 20, palier: 5, poidsCorps: 80 }).map(x => x.kg), [50, 35]);
  for (const p of [null, 80]) for (const c of [0, 10, 60, 90]) for (const x of montee({ nom: ASSISTES[0], charge: c, palier: 5, poidsCorps: p })) assert.ok(x.kg > c);
});
test('ressenti : rien d’inventé', () => { assert.deepEqual(relireRessenti({ e: 4, z: 'genou', n: 2 }), { e: 4, z: 'genou', n: 2 }); assert.deepEqual(relireRessenti({ e: 9, z: 'non', n: 3 }), { z: 'non' }); assert.equal(relireRessenti({ z: 'toString' }), null); });
test('le ressenti est dans la sauvegarde', () => { const R = { 'b-2026-03-09': { e: 3, z: 'dos', n: 1, t: 5 } }, r = lire(exporter(R)); assert.deepEqual(r.donnees, R); assert.deepEqual(r.photos, []); assert.deepEqual(fusionner({}, r.donnees).nouveaux, R); assert.ok(lire(JSON.stringify({ R: { 'b-2026-03-09': { del: 1, t: 6 } } })).donnees['b-2026-03-09'].del); });
test('photos : absentes de la sauvegarde sauf demande, et vérifiées à la lecture', () => {
  const p = { cle: '2026-03-09-face', t: 5, jpeg: '/9j/AAAA' }; assert.ok(!('photos' in JSON.parse(exporter({}))));
  assert.deepEqual(lire(exporter({}, [p])).photos, [p]); assert.deepEqual(photosValides([{ ...p, cle: '../x' }, { ...p, jpeg: 'data:x' }, { ...p, t: 'a' }, null]), []);
});
test('poids de la photo : le plus proche, à dix jours au plus', () => { const l = [{ d: '2026-03-01', v: 80 }, { d: '2026-03-08', v: 81 }]; assert.equal(poidsAu(l, '2026-03-09'), 81); assert.equal(poidsAu(l, '2026-04-09'), null); });
test('rappel photos : une fois par mois', () => { assert.equal(rappelPhotos([], null, '2026-03-09'), false); assert.equal(rappelPhotos(['2026-02-10'], null, '2026-03-09'), false); assert.equal(rappelPhotos(['2026-02-07'], null, '2026-03-09'), true); assert.equal(rappelPhotos(['2026-02-07'], '2026-03-08', '2026-03-09'), false); });
test('cadre : la photo couvre toujours le cadre', () => { for (const [iw, ih] of [[4000, 3000], [3000, 4000], [500, 2000]]) for (const x of [-9, 0, 9]) for (const z of [.2, 1, 9]) { const r = cadrer({ iw, ih, W: 300, H: 400, x, y: x, z }); assert.ok(r.gauche <= 1e-6 && r.haut <= 1e-6 && r.gauche + r.w >= 300 - 1e-6 && r.haut + r.h >= 400 - 1e-6); } });
test('les photos ne passent jamais par le réseau', () => { for (const f of ['photosCorps.js', 'coach/corps.js', 'logique/photosCorps.js', 'coach/bilan.js']) assert.ok(!/fetch\(|XMLHttp|sendBeacon|WebSocket|https?:/.test(fs.readFileSync(new URL('../docs/js/' + f, import.meta.url), 'utf8')), f); });

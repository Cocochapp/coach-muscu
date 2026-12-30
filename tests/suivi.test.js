import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../docs/js/logique/suivi.js';
import { alertes } from '../docs/js/logique/semaine.js';
import { decaler, lundi, jourSemaine, estDate } from '../docs/js/logique/dates.js';
import { lire, fusionner, exporter } from '../docs/js/logique/sauvegarde.js';
const s = (d, n, ...r) => ({ d, id: 'p1', ex: [{ n, s: r.map(([w, x]) => ({ w, r: x, ok: 1 })) }] });

test('dates : changement d’heure, d’année et lundi', () => { assert.equal(decaler('2026-12-31', 1), '2027-01-01'); assert.equal(decaler('2026-03-28', 2), '2026-03-30'); assert.equal(lundi('2027-01-03'), '2026-12-28'); assert.equal(jourSemaine('2026-12-28'), 0); assert.ok(!estDate('2026-02-30')); });
test('tendance : +250 g par semaine', () => { const p = [0, 4, 7, 11, 14].map(i => ({ d: decaler('2026-01-05', i), v: 70 + i * .25 / 7 })); assert.ok(Math.abs(S.tendance(p) - .25) < 1e-9); assert.equal(S.avisPoids(.25), 'bon'); assert.equal(S.avisPoids(.1), 'lent'); assert.equal(S.avisPoids(.5), 'rapide'); assert.equal(S.tendance(p.slice(0, 3)), null); });
test('volume : ×2 pour deux haltères, ×1 pour un seul, 0 pour l’assisté', () => {
  assert.deepEqual(['Curl haltères', 'Pull-over haltère', 'Hack squat', 'Dips assistés'].map(n => S.volume(s('2026-01-05', n, [10, 10]))), [200, 100, 100, 0]);
});
test('records : charge, reps, assisté inversé, pas la première fois', () => {
  const r = (n, a, b) => S.recordsBattus(s('2026-01-12', n, b), a ? [s('2026-01-05', n, a)] : []).length;
  assert.deepEqual([r('Hack squat', [40, 10], [45, 8]), r('Hack squat', [40, 10], [40, 11]), r('Hack squat', [40, 10], [40, 10]), r('Hack squat', [40, 10], [35, 15]), r('Dips assistés', [30, 8], [25, 8]), r('Dips assistés', [30, 8], [35, 12]), r('Hack squat', null, [40, 10])], [1, 1, 0, 0, 1, 0, 0]);
});
test('séries par muscle', () => assert.deepEqual(S.seriesParMuscle([s('2026-01-05', 'X', [1, 1], [1, 1])], () => ({ principaux: ['a'], secondaires: ['b'] })), { a: 2, b: 1 }));
test('durée : ignore un « Terminer » touché trop tard', () => { const x = s('2026-01-05', 'X', [1, 1]); x.t0 = 1e12; x.ex[0].s[0].t = 1e12 + 60 * 6e4; assert.equal(S.duree(x, 1e12 + 65 * 6e4), 65); assert.equal(S.duree(x, 1e12 + 300 * 6e4), 60); });
test('legs à moins de 48 h d’un match, même d’une semaine à l’autre', () => {
  const sem = (legs, match) => alertes('2026-01-05', d => ({ seance: d === legs ? 'l' : '', ping: d === match ? 3 : 0 })).graves.length;
  assert.deepEqual([sem('2026-01-09', '2026-01-10'), sem('2026-01-08', '2026-01-10'), sem('2026-01-07', '2026-01-10'), sem('2026-01-04', '2026-01-05')], [1, 1, 0, 1]);
});
test('import de l’ancienne version', () => {
  const vieux = { cfg: { plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], ping: [0, 0, 0, 0, 0, 3, 0], adj: 150, start: '2026-01-05', t: 5 }, 'w-2026-01-05': { v: 70, t: 6 }, 'f-2026-01-06': { e: { 0: 1 }, sw: { 1: 5 }, t: 7 }, 'c-2026-01-05': { b: { riz: 1 }, t: 8 }, 's-2026-01-05-p1': { d: '2026-01-05', id: 'p1', wk: 1, ex: [{ n: 'Développé incliné haltères', s: [{ w: 10, r: 9, ok: 1 }] }], done: 1, t: 9 }, 's-2026-01-06-u1': { del: 1, t: 10 }, 'x-pirate': { t: 1 } };
  const { donnees: d, ignores } = lire(JSON.stringify(vieux));
  assert.equal(ignores, 1); assert.equal(d.cfg.kcal, 3150); assert.equal(d['f-2026-01-06'].p[1], 'steak-riz'); assert.equal(d['s-2026-01-05-p1'].ex.length, 7); assert.equal(d['s-2026-01-05-p1'].ex[0].s[0].w, 10); assert.equal(d['s-2026-01-06-u1'].del, 1);
  assert.deepEqual(lire(exporter(d)).donnees, d);
});
test('import : texte invalide refusé, contenu piégé écarté', () => {
  assert.throws(() => lire('bonjour')); assert.throws(() => lire('{"a":1}')); assert.throws(() => lire('[]'));
  const d = lire(JSON.stringify({ 's-2026-01-05-p1': { ex: [{ n: '<img onerror=x>', s: [{ w: '<b>', r: 5, ok: 1 }] }, { n: 'constructor', s: [] }] } })).donnees;
  assert.ok(!JSON.stringify(d).includes('<'));
});
test('fusion : le plus récent gagne, le début du programme est conservé', () => {
  const r = fusionner({ 'w-2026-01-05': { v: 71, t: 9 }, cfg: { start: '2026-02-01', t: 9 } }, { 'w-2026-01-05': { v: 70, t: 3 }, 'w-2026-01-06': { v: 70, t: 3 }, cfg: { start: '2026-01-05', ping: [1], t: 3 } });
  assert.deepEqual(Object.keys(r.nouveaux), ['w-2026-01-06', 'cfg']); assert.equal(r.nouveaux.cfg.start, '2026-01-05'); assert.deepEqual(r.nouveaux.cfg.ping, [1]); assert.equal(r.deja, 1);
});

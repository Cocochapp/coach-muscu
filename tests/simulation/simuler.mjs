// Simule 12 semaines pour 7 profils. `npm run simuler` écrit SIMULATIONS.md. Le hasard est fixé : le résultat est toujours le même.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { SEANCES } from '../../docs/js/data/programme.js';
import { conseilPour } from '../../docs/js/logique/conseil.js';
import { semaineSuivie, nbSeries, estAssiste, estPoidsDuCorps } from '../../docs/js/logique/progression.js';
import { analyser, appliquer, annuler, alterner } from '../../docs/js/logique/coach.js';
import { decaler, lundi, jourSemaine } from '../../docs/js/logique/dates.js';
import { conseiller as ancienne } from './ancienne-regle.mjs';
import { comparer } from '../../docs/js/logique/bilan.js';
import { faites, meilleure } from '../../docs/js/logique/suivi.js';
import { musclesProgramme, applique } from '../../docs/js/logique/programme.js';

const DEBUT = '2026-03-02', hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** force(sem, nom) : multiplie la force de départ. absent(sem, id) : séance manquée. ressenti(sem). poids(sem) en kg. mange(sem) : { kcal (part de l'objectif), notes (part des repas notés) }. ping(sem) : jour du match ou null. */
export const PROFILS = {
  'Progrès réguliers': { force: s => 1 + .013 * s, ressenti: () => ({ e: 4, z: 'non' }), poids: s => 75 + .25 * s },
  'Débutant qui progresse vite': { force: s => .75 * (1 + .30 * (1 - Math.exp(-s / 5))), ressenti: () => ({ e: 4, z: 'non' }), poids: s => 75 + .25 * s },
  'Stagnation': { depart: 1, force: s => 1 + .01 * Math.min(s, 2), ressenti: s => ({ e: s > 9 ? 2 : 4, z: 'non' }), poids: s => 75 + .05 * s },
  'Fatigue': { force: (s, n, e) => 1 + .012 * Math.min(s, 4) - .035 * Math.max(0, s - 4 - e.reposes) * (e.reposes ? 0 : 1), ressenti: (s, e) => ({ e: s >= 5 && !e.reposes ? 2 : 4, z: 'non' }), poids: s => 75 + .08 * s, mange: () => ({ kcal: .9, notes: 1 }), match: s => s === 4 ? 5 : null },
  'Séances manquées': { force: s => 1 + .006 * s, ressenti: () => ({ e: 3, z: 'non' }), absent: (s, id, h) => s >= 2 && (id === 'p2' || id === 'u2' && h() < .7), poids: s => 75 + .22 * s },
  'Douleur': { force: s => 1 + .01 * s, ressenti: s => s === 4 ? { e: 4, z: 'genou', n: 2 } : s === 5 ? { e: 3, z: 'genou', n: 5 } : s === 6 ? { e: 3, z: 'genou', n: 2 } : { e: 4, z: 'non' }, poids: s => 75 + .25 * s },
  'Longue pause': { force: s => 1 + .012 * Math.min(s, 4) - (s >= 9 ? .08 - .015 * (s - 9) : 0), ressenti: () => ({ e: 4, z: 'non' }), absent: s => s >= 5 && s <= 8, poids: s => s < 5 ? 75 + .25 * s : 75.5 },
};
/** Force de départ (kg pour une seule répétition ; par haltère s'il y en a deux) : un pratiquant intermédiaire inventé de 75 kg. */
const FORCES = { 'Développé incliné machine': 64, 'Développé couché haltères': 31, 'Élévation latérale poulie': 9, 'Extension triceps au-dessus de la tête, poulie': 30, 'Tirage vertical prise neutre': 72, 'Rowing appui poitrine': 64, 'Pull-over poulie haute': 35, 'Face pull': 34, 'Curl poulie basse': 34, 'Hack squat': 114, 'Soulevé de terre roumain haltères': 34, 'Leg curl assis': 60, 'Leg extension': 70, 'Mollets debout': 120, 'Développé épaules haltères': 23, 'Développé incliné haltères': 28, 'Élévation latérale machine': 31, 'Extension triceps corde': 34, 'Crunch poulie haute': 47, 'Rowing assis poulie': 68, 'Reverse pec deck': 47, 'Curl incliné haltères': 15.5, 'Presse à cuisses': 170, 'Chest press machine': 64, 'Développé épaules machine': 50, 'Élévation latérale haltères': 12.5, 'Oiseau poulie': 9, 'Curl barre EZ': 36, 'Pull-over haltère': 28, 'Mollets à la presse': 150, 'Extension au banc à lombaires': 15, 'Extension triceps à la barre, poulie': 38, 'Extension triceps haltère au-dessus de la tête': 24, 'Crunch machine': 47 };
const FORCE = n => estAssiste(n) ? 66 : FORCES[n] ?? 34;

/** etapes : [{ sem, l0, bilan, faites, avant, etat }]. accepter(proposition) : oui par défaut. */
export function simuler(p, { semaines = 12, accepter = () => true, graine = 7, paliers = {}, regle, repond = true } = {}) {
  const h = hasard(graine), seances = [], ressentis = {}, pesees = [], ajustements = [], etapes = [], ath = { reposes: 0 };
  let e = { prog: Object.fromEntries(Object.entries(SEANCES).map(([id, s]) => [id, structuredClone(s.exercices)])), plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], alterne: 0, kcal: 3000, allegees: [] };
  const semaine = jour => semaineSuivie({ debut: decaler(DEBUT, -7 * (p.avance || 0)), dates: seances.map(s => s.d), allegees: e.allegees, jour }), ping = d => { const s = Math.round((new Date(d) - new Date(DEBUT)) / 6048e5 - .4); return p.match?.(s) === jourSemaine(d) ? 3 : 0; }, ressenti = l => ressentis[l] || null, plan = l => ({ plan: e.alterne ? alterner(e.plan, l) : e.plan, ping: [0, 1, 2, 3, 4, 5, 6].map(i => ping(decaler(l, i))) });
  const etat = () => ({ seances, paliers, poidsCorps: pesees.at(-1)?.v ?? 75, ressenti });
  const journal = {}, repas = d => journal[d] || { kcal: 0, repas: 0 };
  for (let sem = 0; sem < semaines; sem++) {
    for (let j = 0; j < 7; j++) { const m = p.mange?.(sem) || { kcal: 1, notes: 1 }, n = Math.min(4, Math.floor((j + 1) * 4 * m.notes + 1e-9) - Math.floor(j * 4 * m.notes + 1e-9)); journal[decaler(DEBUT, 7 * sem + j)] = { kcal: Math.round(e.kcal * m.kcal), repas: n }; }
    const l0 = decaler(DEBUT, 7 * sem), conseils = [];
    for (let j = 0; j < 7; j++) {
      const d = decaler(l0, j); if ([0, 2, 5].includes(j)) pesees.push({ d, v: Math.round((p.poids(sem + j / 7) + (h() - .5) * (p.bruit ?? .9)) * 10) / 10 });
      const id = plan(l0).plan[j]; if (!id || p.absent?.(sem, id, h)) continue;
      const s = { cle: `s-${d}-${id}`, d, id, wk: semaine(d), done: 1, ex: e.prog[id].map(x => ({ n: x.nom, p: structuredClone(x), s: [] })) };
      s.ex.forEach((x, i) => {
        const c = conseilPour(etat(), s, i, s.cle, s.d, regle), pr = applique(x.p, x.n), n = nbSeries(pr.series, s.wk), f = FORCE(x.n) * p.force(sem, x.n, ath), poids = estAssiste(x.n) ? pesees.at(-1).v : 0, pas = pr.palier, reserve0 = typeof p.depart === 'function' ? p.depart(x.n) : p.depart ?? 5;
        // Première fois : une charge qui laisse 4 à 5 reps, comme demandé.
        const w = estPoidsDuCorps(x.n) ? 0 : c.charge ?? Math.max(pas, Math.round((estAssiste(x.n) ? poids - f / (1 + (pr.min + reserve0) / 30) : f / (1 + (pr.min + reserve0) / 30)) / pas) * pas);
        let reste = 0; for (let k = 0; k < n; k++) { const possible = estPoidsDuCorps(x.n) ? Math.floor(12 * f / FORCE(x.n) - k * .7) : Math.floor(30 * (f / (estAssiste(x.n) ? poids - w : w) - 1) - k * .5 + h() * .6), r = Math.max(1, Math.min(s.wk <= 3 && p.depart == null ? possible - 3 : possible, c.cibles[k])); // les trois premières semaines, on s'arrête à 3 reps de l'échec
          x.s.push({ w, r, ok: 1 }); reste = possible - r; }
        if (repond) x.q = reste <= 0 ? 0 : reste <= 2 ? 1 : reste <= 4 ? 3 : 5; conseils.push({ sem: sem + 1, d, id, nom: x.n, wk: s.wk, vraie: poids ? null : f / (1 + (pr.min + 2) / 30), prevu: c, fait: x.s, q: x.q, p: pr });
      });
      seances.push(s);
    }
    ressentis[l0] = p.ressenti(sem, ath); const jour = decaler(l0, 6);
    const ctx = { l0, jour, seances, programme: Object.fromEntries(Object.entries(e.prog).map(([id, x]) => [id, { exercices: x }])), planType: e.plan, plan, ping, ressenti, pesees, repas, kcal: e.kcal, alterne: e.alterne, allegees: e.allegees, ajustements, semaine, conseil: (s, i) => conseilPour(etat(), s, i, s.cle, s.d, regle) };
    const bilan = analyser(ctx), avant = structuredClone(e), applique_ = [];
    bilan.propositions.forEach((a, k) => {
      const x = { ...structuredClone(a), k: `a-${sem}-${k}`, d: jour }; if (!accepter(a)) { ajustements.push({ ...x, refus: 1 }); return; } if (a.type === 'alternative') x.ancien = e.prog[a.id].find(y => y.nom === a.nom);
      const n = a.type === 'retour' ? annuler(e, ajustements.find(y => y.k === a.retrait)) : appliquer(e, x); if (!n) throw new Error('Inapplicable : ' + a.titre); e = n; ajustements.push(x); applique_.push(x); if (a.type === 'allegee') ath.reposes = sem;
    });
    etapes.push({ sem: sem + 1, wk: semaine(jour), l0, bilan, conseils, applique: applique_, avant, etat: structuredClone(e), ressenti: ressentis[l0] });
  }
  return { etapes, seances, pesees, ajustements, ressentis, etat: e };
}

const kg = (n, y) => estPoidsDuCorps(n) ? '' : `${String(y.w).replace('.', ',')} kg × `, series = (n, l) => kg(n, meilleure(n, l)) + l.map(y => y.r).join(', ');
/** La semaine 12 suit parfois une semaine allégée : on montre celles-ci. */
const SEMAINES_VUES = [1, 4, 8, 11];
/** Moyenne de plusieurs tirages : { echecs, baisses, hausses, part (charge utilisée / charge possible en semaine 11, en %) }. Hors semaine légère et retour de pause. */
export function mesurer(p, { graines = 10, depart = 1, ...o } = {}) {
  let echecs = 0, baisses = 0, hausses = 0; const parts = [];
  for (let g = depart; g < depart + graines; g++) for (const x of simuler(p, { graine: g, ...o }).etapes) for (const c of x.conseils) {
    if (c.prevu.charge == null || c.wk === 7) continue; if (c.fait.some(y => y.r < c.p.min)) echecs++; if (c.prevu.mot === 'Allège' && !/sans cet/.test(c.prevu.raison)) baisses++; if (c.prevu.mot === 'Monte') hausses++; if (c.vraie && x.sem === 11) parts.push(c.fait[0].w / c.vraie);
  }
  const m = x => Math.round(x / graines); return { echecs: echecs / graines, baisses: baisses / graines, hausses: hausses / graines, part: parts.length ? Math.round(100 * parts.reduce((a, b) => a + b) / parts.length) : null, dit: `${m(hausses)} / ${m(echecs)} / ${m(baisses)}` };
}
function comparaison() {
  const l = ['## Ancienne et nouvelle règle', '', 'Moyenne de 10 tirages par profil, sur 12 semaines : hausses / échecs (séance avec une série sous la fourchette) / baisses. Semaine légère et retour de pause non comptés. Entre parenthèses : charge utilisée en semaine 11, en part de la charge possible avec 2 reps en réserve.', '', '| Profil | Ancienne | Nouvelle | Ancienne, sans réponse | Nouvelle, sans réponse |', '|---|---|---|---|---|'];
  for (const [nom, p] of Object.entries(PROFILS)) l.push(`| ${nom} | ${[{ regle: ancienne }, {}, { regle: ancienne, repond: false }, { repond: false }].map(o => mesurer(p, o)).map(x => x.dit + (x.part ? ` (${x.part} %)` : '')).join(' | ')} |`);
  return [...l, ''];
}
export function rapport() {
  const t = ['# Simulations du coach', '', 'Écrit par `npm run simuler`. Douze semaines, sept profils fictifs, toutes les propositions acceptées. Personne de réel. Pour les haltères, les charges sont par haltère.', '', ...comparaison()];
  for (const [nom, p] of Object.entries(PROFILS)) {
    const { etapes } = simuler(p); t.push(`## ${nom}`, '', '| Sem. | Séances | Énergie, douleur | Charges : monte / garde / allège | Décision | Propositions |', '|---|---|---|---|---|---|');
    for (const x of etapes) { const m = q => x.conseils.filter(c => c.prevu.mot === q).length, r = x.ressenti; t.push(`| ${x.sem}${x.wk !== x.sem ? ` (prog. ${x.wk})` : ''} | ${x.bilan.faites} sur ${x.bilan.prevues} | ${r.e}${r.z !== 'non' ? `, ${r.z} ${r.n}` : ''} | ${m('Monte')} / ${m('Garde')} / ${m('Allège')} | ${x.bilan.decision} | ${x.bilan.propositions.map(a => `**${a.titre}** : ${a.detail.join(' ; ')}. ${a.raison}`).concat(x.bilan.conseils.map(c => `_${c}_`)).join('<br>') || '–'} |`); }
    const noms = [...new Set(etapes.flatMap(x => x.conseils.map(c => c.id + '/' + c.nom)))]; t.push('', `| Exercice | ${SEMAINES_VUES.map(x => 'Semaine ' + x).join(' | ')} |`, '|---|---|---|---|---|');
    for (const k of noms) { const l = etapes.flatMap(x => x.conseils.filter(c => c.id + '/' + c.nom === k)), n = l[0].nom; t.push(`| ${n} (${SEANCES[l[0].id].nom}) | ${SEMAINES_VUES.map(w => l.find(c => c.sem === w)).map(c => c ? series(n, c.fait) : '–').join(' | ')} |`); }
    for (const n of ['Hack squat', 'Développé incliné machine', 'Tractions assistées']) { const l = etapes.flatMap(x => x.conseils.filter(c => c.nom === n)); if (l.length) t.push('', `**${n}** : ${l.map(c => `S${c.sem} ${series(n, c.fait)}${c.prevu.mot && c.prevu.mot !== 'Garde' ? ` (${c.prevu.mot})` : ''}`).join(' · ')}`); }
    t.push('');
  }
  return t.join('\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(new URL('../../SIMULATIONS.md', import.meta.url), rapport()); console.log('SIMULATIONS.md écrit'); }

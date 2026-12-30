// Relie le coach de la semaine aux données : ce qu'il propose, ce que tu acceptes, ce que tu annules. Rien ne change sans ton accord.
import { analyser, appliquer, annuler, avisCalories, kcalPossible, messageRepas } from './logique/coach.js';
import { iso, lundi, decaler, ecart } from './logique/dates.js';
import { relireProgramme } from './logique/programme.js';
import { SEANCES } from './data/programme.js';
import { minuscule } from './logique/progression.js';
import * as M from './modele.js';
import { R, cles, ecrire, lireCle } from './stockage.js';

const MOTIF_JOURS = 21; // la raison d'un changement reste affichée trois semaines
/** Du plus ancien au plus récent. k : la clé. */
export const ajustements = () => cles('a-').map(k => ({ k, ...R[k] }));
const contexte = l0 => ({
  l0, jour: iso(), seances: M.seances(), programme: M.programme(), planType: M.reglages().plan, plan: M.semaineDe, ping: d => M.jourPlan(d).ping, ressenti: M.ressenti,
  pesees: M.pesees(), repas: M.mangeLe, kcal: M.reglages().kcal, alterne: M.reglages().alterne, allegees: M.reglages().allegees, ajustements: ajustements(), semaine: M.semaineActuelle,
  conseil: (s, i) => M.conseil(s.cle, M.ouvrirSeance(s.cle), i),
});
/** Le bilan est prêt le dimanche, ou dès que toutes les séances prévues sont faites et terminées. */
export function pret(l0) {
  const fin = decaler(l0, 6), j = iso(); if (j >= fin) return true; if (l0 > j) return false;
  const s = M.seances().filter(x => x.d >= l0 && x.d <= fin), n = M.semaineDe(l0).plan.filter(Boolean).length; return n > 0 && new Set(s.filter(x => x.done).map(x => x.id)).size >= n;
}
const noteeEn = l0 => M.seances().some(s => lundi(s.d) === l0);
/** Une semaine plus ancienne se relit, mais ne propose plus rien. */
export const actuelle = l0 => l0 === lundi(iso()) || l0 === decaler(lundi(iso()), -7);
/** La semaine à montrer : celle-ci si elle est finie, sinon la dernière : ses propositions restent disponibles toute la semaine. */
export function semaineAVoir() { const l = lundi(iso()), a = decaler(l, -7); return noteeEn(l) && pret(l) || !noteeEn(a) ? l : a; }
export const analyse = l0 => { const r = analyser(contexte(l0)); if (!actuelle(l0) || !pret(l0)) r.propositions = []; return r; };
export const attendu = () => { const l = semaineAVoir(); return pret(l) && noteeEn(l) && !M.ressenti(l) ? l : null; };

const etat = () => { const r = M.reglages(); return { prog: Object.fromEntries(Object.entries(M.programme()).map(([id, s]) => [id, structuredClone(s.exercices)])), plan: r.plan, alterne: r.alterne, kcal: r.kcal, allegees: r.allegees }; };
function enCfg(e) {
  const prog = Object.fromEntries(Object.entries(e.prog).filter(([id, l]) => JSON.stringify(l) !== JSON.stringify(SEANCES[id].exercices))), sur = relireProgramme(prog); if (Object.keys(sur).length !== Object.keys(prog).length) return null; // jamais un programme abîmé
  return { ...lireCle('cfg'), prog: sur, plan: e.plan, alterne: e.alterne, kcal: e.kcal, allegees: e.allegees, t: Date.now() };
}
const cle = () => { for (let i = 1; ; i++) { const k = `a-${iso()}-${String(i).padStart(2, '0')}`; if (!R[k]) return k; } };
/** Applique une ou plusieurs propositions. Rend le nombre de changements faits. */
export async function appliquerTout(l) {
  let n = 0;
  for (const p of l) {
    const a = { ...structuredClone(p), d: iso() }; let e = etat();
    if (a.type === 'alternative') { a.ancien = e.prog[a.id].find(x => x.nom === a.nom); if (!a.ancien) continue; }
    e = a.type === 'retour' ? annuler(e, R[a.retrait]) : appliquer(e, a); const cfg = e && enCfg(e); if (!cfg) continue;
    if (await ecrire({ cfg, [cle()]: { ...a, t: Date.now() } })) n++; // le réglage et sa trace ensemble, ou rien
  }
  return n;
}
export const garder = p => ecrire({ [cle()]: { ...structuredClone(p), d: iso(), refus: 1, t: Date.now() } });
export const reproposer = k => M.poser(k, { del: 1 });
/** Annulable : pas déjà annulé, et pas un repos de zone déjà repris. */
export const annulable = a => !a.annule && !a.refus && !(a.type === 'retrait' && ajustements().some(b => b.type === 'retour' && !b.annule && b.retrait === a.k));
export async function annulerUn(k) {
  const a = lireCle(k); if (!a || !annulable({ k, ...a })) return false; const e = a.type === 'retour' ? appliquer(etat(), R[a.retrait]) : annuler(etat(), a), cfg = e && enCfg(e);
  return !!cfg && ecrire({ cfg, [k]: { ...a, annule: 1, t: Date.now() } });
}
/** Pour l'écran du poids : le même avis que dans le bilan. */
export const calories = () => { const dernier = ajustements().filter(a => a.type === 'kcal' && !a.refus && !a.annule).map(a => a.d).sort().at(-1); const avis = avisCalories({ pesees: M.pesees(), kcal: M.reglages().kcal, jour: iso(), dernier, repas: M.mangeLe }); return { avis, possible: kcalPossible(avis), message: avis?.attente ? '' : messageRepas(avis, M.reglages().kcal), dernier, reste: dernier ? Math.max(0, 14 - ecart(dernier, iso())) : 0 }; };
/** Pourquoi un exercice a changé récemment : « Remplace Hack squat : douleur à 5 sur 10. » Vide si rien n'a changé. */
export function motif(id, nom, jour) {
  for (const a of ajustements().reverse()) {
    if (!annulable(a) || a.d > jour || ecart(a.d, jour) > MOTIF_JOURS) continue; const r = a.type === 'retrait' && a.retires.find(x => x.id === id && x.par === nom);
    const quoi = r ? `Remplace ${r.ex.nom}` : a.id !== id ? '' : a.type === 'alternative' && a.nouveau === nom ? `Remplace ${a.nom}` : a.nom !== nom ? '' : a.type === 'plus' ? '1 série de plus' : a.type === 'moins' ? '1 série de moins' : '';
    if (quoi) return `${quoi} : ${minuscule(a.raison.split('. ')[0].replace(/\.$/, ''))}.`;
  }
  return '';
}

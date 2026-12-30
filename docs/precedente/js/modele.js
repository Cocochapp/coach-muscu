// Relie le stockage aux règles : réglages, séance en cours, historique.
import { R, cles, lireCle, poser, meta, poserMeta } from './stockage.js';
import { SEANCES } from './data/programme.js';
import { SEANCES_V1 } from './data/ancien.js';
import { applique, relireProgramme } from './logique/programme.js';
import { iso, decaler, lundi, jourSemaine } from './logique/dates.js';
import * as P from './logique/progression.js';
import { conseilPour } from './logique/conseil.js';
import { alterner } from './logique/coach.js';
import { faites, totalSeries } from './logique/suivi.js';
import { OBJECTIF_BASE, journee, platsDuJour } from './logique/calories.js';

const DEFAUT = { plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], ping: [0, 0, 0, 0, 0, 0, 0], kcal: OBJECTIF_BASE, start: '', fav: [], pal: {}, alterne: 0, allegees: [] };
export const reglages = () => ({ ...DEFAUT, ...lireCle('cfg') });
export const regler = v => poser('cfg', { ...lireCle('cfg'), ...v });

/** Semaine datée, sinon la semaine type. Version à 4 séances : Push 2 et Pull 2 alternent. */
export const semaineDe = jour => { const l = lundi(jour), p = lireCle('p-' + l); if (p) return p; const r = reglages(); return r.alterne ? { ...r, plan: alterner(r.plan, l) } : r; };
export const jourPlan = jour => { const s = semaineDe(jour), i = jourSemaine(jour); return { seance: s.plan[i], ping: s.ping[i] }; };

export const seances = () => cles('s-').map(k => ({ cle: k, ...R[k] })).filter(s => totalSeries(s) > 0);
export const pesees = () => cles('w-').map(k => ({ d: k.slice(2), v: R[k].v }));
export const poidsCorps = () => pesees().at(-1)?.v ?? null;
export const semaineActuelle = (jour = iso()) => { const r = reglages(); return P.semaineSuivie({ debut: r.start, dates: cles('s-').filter(k => totalSeries(R[k]) > 0).map(k => k.slice(2, 12)), allegees: r.allegees, jour }); };

/** La séance à ouvrir : celle en cours, celle déjà faite aujourd'hui, sinon la prochaine du programme. */
export function seanceDuJour() {
  const jour = iso(), a = meta().actif, r = a && lireCle(a.cle);
  if (r && !r.done && Date.now() - a.t < 3 * 36e5 && totalSeries(r)) return a.cle;
  const faite = seances().filter(s => s.d === jour).at(-1);
  if (faite) return faite.cle;
  for (let i = 0; i < 7; i++) { const id = jourPlan(decaler(jour, i)).seance; if (id) return `s-${jour}-${id}`; }
  return `s-${jour}-p1`;
}
export function ouvrirSeance(cle) {
  const r = lireCle(cle), d = cle.slice(2, 12), id = cle.slice(13), prevu = programme()[id].exercices;
  // Une séance commencée garde son programme (p). Avant ce champ, c'était le premier programme.
  if (r && (totalSeries(r) || r.done || r.cours || r.ex.length === prevu.length && r.ex.every((x, i) => JSON.stringify(x.p) === JSON.stringify(prevu[i])))) {
    const s = structuredClone(r); s.ex.forEach((x, i) => { x.p ||= structuredClone(SEANCES_V1[id].exercices[i]); }); return s;
  }
  return { d, id, wk: semaineActuelle(d), ex: prevu.map(e => ({ n: e.nom, s: [], p: structuredClone(e) })) };
}
/** Le programme avec les séances modifiées par l'utilisateur. */
export function programme() {
  const v = relireProgramme(reglages().prog);
  return Object.fromEntries(Object.entries(SEANCES).map(([id, s]) => [id, { ...s, exercices: v[id] || s.exercices, modifie: !!v[id] }]));
}
export async function changerProgramme(id, exercices) {
  const { [id]: _, ...autres } = relireProgramme(reglages().prog), origine = JSON.stringify(exercices) === JSON.stringify(SEANCES[id].exercices);
  return regler({ prog: origine ? autres : { ...autres, [id]: exercices } });
}
export const programmeOrigine = () => regler({ prog: {} });
export const prescrit = (s, i) => applique(s.ex[i].p, s.ex[i].n);
export const nbPrevues = (s, i) => P.nbSeries(prescrit(s, i).series, s.wk);
export const complet = (s, i) => faites(s.ex[i]).length >= nbPrevues(s, i);
export const palier = (nom, ex) => reglages().pal[nom] || P.palierDefaut(nom, ex);

export const ressenti = l => lireCle('b-' + l);
/** jour : le jour où l'exercice sera fait, si ce n'est pas celui de la séance s. */
export const conseil = (cle, s, i, jour = s.d) => conseilPour({ seances: seances(), paliers: reglages().pal, poidsCorps: poidsCorps(), ressenti }, s, i, cle, jour);

/** Ce qui est noté comme mangé un jour : { kcal, repas }. */
export const mangeLe = jour => { const e = lireCle('f-' + jour)?.e || {}, n = [0, 1, 2, 3].filter(i => e[i]); return { kcal: n.length ? n.reduce((t, i) => t + jourRepas(jour).repas[i].total.kcal, 0) : 0, repas: n.length }; };
export const jourRepas = jour => journee(platsDuJour(jour, lireCle('f-' + jour)?.p), reglages().kcal);

/** Sauvegarde à faire si la dernière (ou la première donnée) a plus de 7 jours. */
export const sauvegardeEnRetard = () => {
  const m = meta(), depuis = m.sauvegarde || m.premier;
  return !!depuis && Date.now() - depuis > 7 * 864e5 && (seances().length || pesees().length > 1);
};
export { poserMeta };
export { poser };
export const metaVeille = () => meta().veilleVue;

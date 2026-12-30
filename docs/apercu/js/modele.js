// Relie le stockage aux règles : réglages, séance en cours, historique.
import { R, cles, lireCle, poser, meta, poserMeta } from './stockage.js';
import { SEANCES } from './data/programme.js';
import { SEANCES_V1 } from './data/ancien.js';
import { applique, relireProgramme } from './logique/programme.js';
import { iso, decaler, lundi, jourSemaine } from './logique/dates.js';
import * as P from './logique/progression.js';
import { faites, totalSeries } from './logique/suivi.js';
import { OBJECTIF_BASE, journee, platsDuJour } from './logique/calories.js';

const DEFAUT = { plan: ['p1', 'u1', 'l', '', 'p2', 'u2', ''], ping: [0, 0, 0, 0, 0, 0, 0], kcal: OBJECTIF_BASE, start: '', fav: [], pal: {} };
export const reglages = () => ({ ...DEFAUT, ...lireCle('cfg') });
export const regler = v => poser('cfg', { ...lireCle('cfg'), ...v });

export const semaineDe = jour => lireCle('p-' + lundi(jour)) || reglages();
export const jourPlan = jour => { const s = semaineDe(jour), i = jourSemaine(jour); return { seance: s.plan[i], ping: s.ping[i] }; };

export const seances = () => cles('s-').map(k => ({ cle: k, ...R[k] })).filter(s => totalSeries(s) > 0);
export const pesees = () => cles('w-').map(k => ({ d: k.slice(2), v: R[k].v }));
export const poidsCorps = () => pesees().at(-1)?.v ?? null;
export const semaineActuelle = (jour = iso()) => P.semaineProgramme(reglages().start, jour);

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

export function conseil(cle, s, i) {
  const ex = prescrit(s, i), nom = s.ex[i].n;
  const historique = seances().filter(x => x.cle !== cle && x.d <= s.d).reverse()
    .flatMap(x => x.ex.filter(z => z.n === nom && faites(z).length).map(z => ({ semaine: x.wk, series: faites(z) })));
  return P.conseiller({ nom, ex, historique, semaine: s.wk, palier: palier(nom, ex), poidsCorps: poidsCorps() });
}

export const jourRepas = jour => journee(platsDuJour(jour, lireCle('f-' + jour)?.p), reglages().kcal);

/** Sauvegarde à faire si la dernière (ou la première donnée) a plus de 7 jours. */
export const sauvegardeEnRetard = () => {
  const m = meta(), depuis = m.sauvegarde || m.premier;
  return !!depuis && Date.now() - depuis > 7 * 864e5 && (seances().length || pesees().length > 1);
};
export { poserMeta };
export { poser };
export const metaVeille = () => meta().veilleVue;

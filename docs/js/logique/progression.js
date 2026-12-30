// Règles de progression. Fonctions pures : aucune lecture de l'écran ni du stockage.
import { SEMAINES, ASSISTES, POIDS_DU_CORPS, estHaltere } from '../data/programme.js';
import { ecart } from './dates.js';
import { fr } from './nombres.js';

const BAISSE = 0.10, BAISSE_MAX = 0.20, EPS = 1e-9;
const net = n => Math.round(n * 1000) / 1000;

export const estAssiste = nom => ASSISTES.includes(nom);
export const estPoidsDuCorps = nom => POIDS_DU_CORPS.includes(nom);

/** Semaine 1 à 12, puis retour à la semaine 4. */
export function semaineProgramme(debut, jour) {
  if (!debut) return 1;
  const s = Math.max(1, Math.floor(ecart(debut, jour) / 7) + 1);
  return s <= 12 ? s : (s - 4) % 9 + 4;
}
export const consigneSemaine = s => SEMAINES.find(p => s >= p.de && s <= p.a);
export const nbSeries = (n, s) => s === 1 ? Math.min(2, n) : s === 2 ? Math.min(3, n) : s === 7 ? Math.ceil(n / 2) : n;

/** Palier par défaut : 2 kg aux haltères, 5 kg d'aide, sinon celui du programme. */
export const palierDefaut = (nom, ex) => estHaltere(nom) ? 2 : estAssiste(nom) ? 5 : ex.palier;

/**
 * Baisse de 10 %, arrondie au palier le plus proche.
 * Si rien ne change : un palier de moins. Si la baisse dépasse 20 % : charge gardée.
 */
export function baisser(charge, palier) {
  let c = net(Math.round(charge * (1 - BAISSE) / palier) * palier);
  if (c >= charge - EPS) c = net(charge - palier);
  const garde = c <= 0 || (charge - c) / charge > BAISSE_MAX + EPS;
  return { charge: garde ? charge : c, garde };
}

/**
 * Même règle pour un exercice assisté, en ajoutant de l'aide.
 * La baisse se mesure sur la charge réellement soulevée : poids du corps moins aide.
 * Sans poids du corps connu, on ajoute un palier.
 */
export function ajouterAide(aide, palier, poidsCorps) {
  if (!poidsCorps || poidsCorps <= aide) return { charge: net(aide + palier), garde: false };
  const soulevee = poidsCorps - aide;
  let a = net(Math.round((aide + soulevee * BAISSE) / palier) * palier);
  if (a <= aide + EPS) a = net(aide + palier);
  const garde = (a - aide) / soulevee > BAISSE_MAX + EPS;
  return { charge: garde ? aide : a, garde };
}

const maxi = s => Math.max(...s.map(y => y.w || 0));
const moyenne = s => s.reduce((a, y) => a + y.r, 0) / s.length;

/**
 * Conseil du jour.
 * historique : séances passées de l'exercice, la plus récente d'abord : { semaine, series: [{ w, r }] }.
 * Retourne { derniere, raison, charge, reps, sens } ; charge = null si aucune charge à proposer.
 */
export function conseiller({ nom, ex, historique, semaine, palier, poidsCorps }) {
  const { min, max } = ex, pdc = estPoidsDuCorps(nom), as = estAssiste(nom);
  const pas = palier || palierDefaut(nom, ex);
  if (!historique.length) return {
    derniere: null, charge: null, reps: min, sens: 'debut',
    raison: pdc ? `Vise ${min} reps propres.` : `Première fois : choisis une ${as ? 'aide' : 'charge'} qui te laisse 4 à 5 reps en réserve.`,
  };
  const normales = historique.filter(h => h.semaine !== 7), ref = normales[0] || historique[0];
  const pire = Math.min(...ref.series.map(y => y.r)), derniere = ref.series;
  const rep = (charge, reps, sens, raison) => ({ derniere, charge, reps, sens, raison });
  if (pdc) {
    if (semaine === 7) return rep(null, min, 'leger', 'Semaine légère : reste facile.');
    return rep(null, Math.min(max, pire + 1), pire >= max ? 'egal' : 'plus', pire >= max ? 'Haut de la fourchette atteint : ralentis la descente pour durcir.' : 'Vise une rep de plus.');
  }
  const kg = maxi(ref.series), alleger = () => as ? ajouterAide(kg, pas, poidsCorps) : baisser(kg, pas);

  if (semaine === 7) {
    const b = alleger();
    return rep(b.charge, min, 'leger', b.garde
      ? 'Semaine légère : même charge, le palier serait trop grand. Moins de séries, 4 à 5 reps en réserve.'
      : `Semaine légère : ${as ? 'un peu plus d’aide' : 'environ 10 % de moins'}. Reste facile.`);
  }
  if (pire >= max) {
    if (as && kg <= 0) return rep(0, min, 'plus', 'Tu n’as plus besoin d’aide : passe à la version sans assistance.');
    return as ? rep(net(Math.max(0, kg - pas)), min, 'plus', `Toutes tes séries à ${max} reps : enlève ${fr(Math.min(pas, kg))} kg d’aide.`)
      : rep(net(kg + pas), min, 'plus', `Toutes tes séries à ${max} reps : ajoute ${fr(pas)} kg.`);
  }
  if (pire < min) {
    if (as) return rep(net(kg + pas), min, 'moins', `Une série sous ${min} reps : ajoute ${fr(pas)} kg d’aide.`);
    if (kg - pas <= 0) return rep(kg, min, 'egal', `Une série sous ${min} reps, mais c’est déjà le plus petit palier : garde la charge.`);
    return rep(net(kg - pas), min, 'moins', `Une série sous ${min} reps : enlève ${fr(pas)} kg.`);
  }
  const trois = normales.slice(0, 3), m = trois.map(h => moyenne(h.series));
  if (trois.length === 3 && trois.every(h => maxi(h.series) === kg) && m[0] <= m[1] && m[1] <= m[2]) {
    const b = alleger();
    return rep(b.charge, min, b.garde ? 'egal' : 'moins', b.garde
      ? `3 séances sans progrès. Baisser d’un palier serait trop : garde la charge et repars à ${min} reps.`
      : `3 séances sans progrès : ${as ? 'ajoute un peu d’aide' : 'allège d’environ 10 %'} et repars.`);
  }
  return rep(kg, Math.min(max, pire + 1), 'egal', 'Même charge, vise une rep de plus par série.');
}

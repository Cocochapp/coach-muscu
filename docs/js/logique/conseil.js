// Le conseil d'un exercice dans une séance, à partir de tout le passé. Partagé par l'app et par les simulations.
import { conseiller, passe, palierDefaut, nbSeries } from './progression.js';
import { applique } from './programme.js';
import { gele } from './coach.js';
/** etat : { seances, paliers, poidsCorps, ressenti(lundi) }. s : séance avec ce qui est prévu (p) pour chaque exercice. regle : une autre règle de charge, pour les comparer en simulation. */
export function conseilPour(etat, s, i, cle, jour = s.d, regle = conseiller) {
  const nom = s.ex[i].n, ex = applique(s.ex[i].p, nom);
  return regle({ nom, ex, ...passe(etat.seances, nom, { id: s.id, avant: s.d, sauf: cle }), semaine: s.wk, palier: etat.paliers?.[nom] || palierDefaut(nom, ex), poidsCorps: etat.poidsCorps, n: nbSeries(ex.series, s.wk), jour, gel: gele(nom, jour, etat.ressenti) });
}

// Bilan de la semaine : le ressenti, la comparaison de deux séances, les repas. Fonctions pures.
import { meilleure } from './suivi.js';
import { estAssiste, estPoidsDuCorps } from './progression.js';

export const ZONES = { epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet', dos: 'Dos', hanche: 'Hanche', genou: 'Genou', cheville: 'Cheville', autre: 'Autre' };
/** Réponses relues : rien d'inventé, rien d'abîmé. e : énergie 1 à 5. z : zone ou « non ». n : intensité 0 à 10. v : douleur vive ou qui descend dans un membre. */
export function relireRessenti(r) {
  const o = {}, entier = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (entier(r?.e, 1, 5)) o.e = r.e;
  if (r?.z === 'non') o.z = 'non'; else if (Object.hasOwn(ZONES, r?.z ?? '')) { o.z = r.z; if (entier(r.n, 0, 10)) o.n = r.n; if (r.v) o.v = 1; }
  return Object.keys(o).length ? o : null;
}

/** 1 si a est mieux que b, -1 si moins bien, 0 si pareil. La charge d'abord, puis le total des reps à cette charge. */
export function comparer(nom, a, b) {
  const x = meilleure(nom, a), y = meilleure(nom, b), pdc = estPoidsDuCorps(nom);
  if (!pdc && x.w !== y.w) return (x.w > y.w) !== estAssiste(nom) ? 1 : -1;
  const m = l => pdc ? l : l.filter(s => s.w === x.w), p = m(a), q = m(b), k = Math.min(p.length, q.length), somme = l => l.slice(0, k).reduce((t, s) => t + s.r, 0);
  return Math.sign(somme(p) - somme(q)); // mêmes premières séries : une séance de 2 séries se compare à une séance de 4
}
/** Moyenne des jours où au moins un repas est noté. jours : [{ kcal, prot, repas }]. */
export function moyenneRepas(jours) {
  const l = jours.filter(j => j.repas > 0), n = l.length; if (!n) return null;
  return { jours: n, repas: l.reduce((t, j) => t + j.repas, 0), kcal: Math.round(l.reduce((t, j) => t + j.kcal, 0) / n), prot: Math.round(l.reduce((t, j) => t + j.prot, 0) / n) };
}

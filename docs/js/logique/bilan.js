// Bilan de la semaine : ce qui progresse, ce qui stagne, et le texte à copier. Fonctions pures.
import { decaler } from './dates.js';
import { faites, meilleure } from './suivi.js';
import { estAssiste, estPoidsDuCorps } from './progression.js';

export const ZONES = { epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet', dos: 'Dos', hanche: 'Hanche', genou: 'Genou', cheville: 'Cheville', autre: 'Autre' };
export const INTENSITES = { 1: 'Légère', 2: 'Moyenne', 3: 'Forte' };
/** Réponses relues : rien d'inventé, rien d'abîmé. */
export function relireRessenti(v) {
  const o = {}; if (Number.isInteger(v?.e) && v.e >= 1 && v.e <= 5) o.e = v.e;
  if (v?.z === 'non') o.z = 'non'; else if (Object.hasOwn(ZONES, v?.z ?? '')) { o.z = v.z; if (Object.hasOwn(INTENSITES, v.n ?? '')) o.n = +v.n; }
  return Object.keys(o).length ? o : null;
}

/** 1 si a est mieux que b, -1 si moins bien, 0 si pareil. La charge d'abord, puis les répétitions de la meilleure série, puis la moyenne. */
export function comparer(nom, a, b) {
  const x = meilleure(nom, a), y = meilleure(nom, b), pdc = estPoidsDuCorps(nom);
  if (!pdc && x.w !== y.w) return (x.w > y.w) !== estAssiste(nom) ? 1 : -1;
  if (x.r !== y.r) return x.r > y.r ? 1 : -1;
  const moy = l => { const z = pdc ? l : l.filter(s => s.w === x.w); return z.reduce((t, s) => t + s.r, 0) / z.length; }, d = moy(a) - moy(b);
  return Math.abs(d) < .01 ? 0 : d > 0 ? 1 : -1;
}
/**
 * Un exercice par ligne : { nom, etat, avant, apres, stagne }.
 * etat : premiere, progres, egal, recul, leger. La semaine légère (7) ne sert jamais de référence.
 * stagne : trois séances de suite sans mieux faire.
 */
export function exercicesSemaine(seances, l0) {
  const fin = decaler(l0, 7), h = new Map();
  for (const s of [...seances].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) if (s.d < fin) for (const x of s.ex) { const f = faites(x); if (f.length) { if (!h.has(x.n)) h.set(x.n, []); h.get(x.n).push({ d: s.d, wk: s.wk, series: f }); } }
  const res = [];
  for (const [nom, l] of h) {
    const ici = l.filter(x => x.d >= l0); if (!ici.length) continue;
    const pleines = ici.filter(x => x.wk !== 7), avant = l.filter(x => x.d < l0 && x.wk !== 7).at(-1), top = meilleure(nom, (pleines.length ? pleines : ici).flatMap(x => x.series));
    if (!pleines.length) { res.push({ nom, etat: 'leger', apres: top, stagne: false }); continue; }
    if (!avant) { res.push({ nom, etat: 'premiere', apres: top, stagne: false }); continue; }
    const mieux = pleines.reduce((m, x) => comparer(nom, x.series, m.series) > 0 ? x : m), c = comparer(nom, mieux.series, avant.series), n = l.filter(x => x.wk !== 7).slice(-3);
    const stagne = c <= 0 && n.length === 3 && comparer(nom, n[1].series, n[0].series) <= 0 && comparer(nom, n[2].series, n[1].series) <= 0;
    res.push({ nom, etat: c > 0 ? 'progres' : c < 0 ? 'recul' : 'egal', avant: meilleure(nom, avant.series), apres: meilleure(nom, mieux.series), stagne });
  }
  return res;
}
/** Moyenne des jours où au moins un repas est noté. jours : [{ kcal, prot, repas }]. */
export function moyenneRepas(jours) {
  const l = jours.filter(j => j.repas > 0), n = l.length; if (!n) return null;
  return { jours: n, repas: l.reduce((t, j) => t + j.repas, 0), kcal: Math.round(l.reduce((t, j) => t + j.kcal, 0) / n), prot: Math.round(l.reduce((t, j) => t + j.prot, 0) / n) };
}

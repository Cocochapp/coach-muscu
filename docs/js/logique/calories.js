// Calories et quantités, toujours calculées depuis les ingrédients.
import { ALIMENTS, FECULENTS } from '../data/aliments.js';
import { PAR_ID, MENUS } from '../data/plats.js';
import { CALORIES } from '../data/regles.js';
import { jourSemaine } from './dates.js';

export const OBJECTIF_BASE = 3000, OBJECTIF_MIN = CALORIES.MIN, OBJECTIF_MAX = CALORIES.MAX, PAS_OBJECTIF = CALORIES.PAS;

// Jamais modifiés : viande, œufs, légumes, et les fruits (on ne coupe pas une pomme en 0,7).
const FIXES = ['poulet', 'dinde', 'boeuf', 'jambon', 'oeuf', 'salade', 'tom', 'conc', 'mais', 'radis', 'car', 'banane', 'pomme', 'orange'];
export const estFixe = k => FIXES.includes(k);
const estFeculent = k => FECULENTS.includes(k);
const estSouple = k => !estFixe(k) && !estFeculent(k);
const PAS = { pain: 20, lait: 10 };
const borner = (v, a, b) => Math.max(a, Math.min(b, v));
const arrondir = (k, g) => { const p = PAS[k] || (g < 20 && estSouple(k) ? 1 : 5); return Math.max(p, Math.round(g / p) * p); };

export const kcal = (k, g) => g * ALIMENTS[k].kcal / 100;
export const total = liste => liste.reduce((t, [k, g]) => {
  const a = ALIMENTS[k];
  return { kcal: t.kcal + g * a.kcal / 100, prot: t.prot + g * a.prot / 100, gluc: t.gluc + g * a.gluc / 100, lip: t.lip + g * a.lip / 100 };
}, { kcal: 0, prot: 0, gluc: 0, lip: 0 });

/** Ajuste d'abord les féculents ; s'ils ne suffisent pas, le pain, l'avoine, les laitages et les matières grasses. */
export function ajuster(ids, objectif) {
  const base = ids.map(id => Object.entries(PAR_ID[id].ing));
  const somme = test => base.flat().reduce((t, [k, g]) => t + (test(k) ? kcal(k, g) : 0), 0);
  const fixe = somme(estFixe), fec = somme(estFeculent), souple = somme(estSouple);
  let qf = fec ? borner((objectif - fixe - souple) / fec, .5, 1.7) : 1;
  const manque = objectif - fixe - souple - fec * qf;
  let qs = 1;
  if (Math.abs(manque) > objectif * .01 && souple) {
    qs = borner((objectif - fixe - fec * qf) / souple, .4, 1.8);
    if (fec) qf = borner((objectif - fixe - souple * qs) / fec, .35, 2.1);
  }
  return base.map(l => l.map(([k, g]) => estFeculent(k) ? [k, Math.round(g * qf / 5) * 5] : estSouple(k) && qs !== 1 ? [k, arrondir(k, g * qs)] : [k, g]));
}

export const platsDuJour = (jour, choix = {}) => MENUS[jourSemaine(jour)].map((id, m) => PAR_ID[choix[m]] ? choix[m] : id);

export function journee(ids, objectif) {
  const quantites = ajuster(ids, objectif);
  return { repas: ids.map((id, i) => ({ plat: PAR_ID[id], ing: quantites[i], total: total(quantites[i]) })), total: total(quantites.flat()) };
}

const demi = n => { const e = Math.floor(n), d = n - e >= .25; return d ? (e ? `${e} ½` : '½') : String(e); };
export function quantite(k, g, achat) {
  const a = ALIMENTS[k];
  if (k === 'pain' && !achat) { const n = Math.round(g / a.piece * 2) / 2; return `${demi(n)} tranche${n >= 2 ? 's' : ''}`; }
  if (a.piece) { const n = Math.ceil(g / a.piece - .01); return n + (k === 'pain' ? (n > 1 ? ' tranches' : ' tranche') : ''); }
  if (g >= 1000) return String(Math.round(g / 10) / 100).replace('.', ',') + (k === 'lait' ? ' l' : ' kg');
  return g + (k === 'lait' ? ' ml' : ' g');
}

export function courses(jours) {
  const l = {};
  for (const j of jours) for (const r of j.repas) for (const [k, g] of r.ing) l[k] = (l[k] || 0) + g;
  return l;
}

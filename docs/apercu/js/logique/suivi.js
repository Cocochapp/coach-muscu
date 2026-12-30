// Tendance du poids, records, volume, séries par muscle.
import { ecart, lundi } from './dates.js';
import { estAssiste, estPoidsDuCorps } from './progression.js';
import { parHaltere } from '../data/programme.js';

export const faites = x => (x.s || []).filter(y => y && y.ok);

/** Pente en kg par semaine sur 21 jours. null s'il y a moins de 4 pesées ou moins de 10 jours. */
export function tendance(pesees, fenetre = 21) {
  if (!pesees.length) return null;
  const pts = pesees.map(p => [ecart(pesees[0].d, p.d), p.v]), fin = pts.at(-1)[0], b = pts.filter(p => p[0] >= fin - fenetre);
  if (b.length < 4 || fin - b[0][0] < 10) return null;
  const mx = b.reduce((s, p) => s + p[0], 0) / b.length, my = b.reduce((s, p) => s + p[1], 0) / b.length;
  return 7 * b.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / b.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
}
/** Marge d'erreur de la tendance, en kg par semaine : grande si les pesées sautent beaucoup d'un jour à l'autre. */
export function marge(pesees, fenetre = 21) {
  const fin = pesees.at(-1).d, l = pesees.filter(p => ecart(p.d, fin) <= fenetre), x = l.map(p => ecart(l[0].d, p.d)), n = l.length, mx = x.reduce((a, b) => a + b, 0) / n, my = l.reduce((a, p) => a + p.v, 0) / n, sxx = x.reduce((a, b) => a + (b - mx) ** 2, 0), k = x.reduce((a, b, i) => a + (b - mx) * (l[i].v - my), 0) / sxx;
  return n < 3 ? Infinity : 7 * Math.sqrt(x.reduce((a, b, i) => a + (l[i].v - my - k * (b - mx)) ** 2, 0) / (n - 2) / sxx);
}

export function volume(seance) {
  return seance.ex.reduce((t, x) => t + (estAssiste(x.n) ? 0 : faites(x).reduce((a, y) => a + (y.w || 0) * y.r * (parHaltere(x.n) ? 2 : 1), 0)), 0);
}
export const totalSeries = s => s.ex.reduce((t, x) => t + faites(x).length, 0);

const mieux = (nom, a, b) => { // a bat-il b ?
  if (estPoidsDuCorps(nom)) return a.r > b.r;
  if (a.w !== b.w) return estAssiste(nom) ? a.w < b.w : a.w > b.w;
  return a.r > b.r;
};
export const meilleure = (nom, series) => series.reduce((m, y) => !m || mieux(nom, y, m) ? y : m, null);

/** Records battus par la séance, face aux séances d'avant. Une première fois n'est pas un record. */
export function recordsBattus(seance, avant) {
  const res = [];
  for (const x of seance.ex) {
    const top = meilleure(x.n, faites(x)), vieux = meilleure(x.n, avant.flatMap(s => s.ex.filter(z => z.n === x.n).flatMap(faites)));
    if (top && vieux && mieux(x.n, top, vieux)) res.push({ nom: x.n, nouveau: top, ancien: vieux });
  }
  return res;
}

/** Séries par muscle : 1 pour un muscle principal, 0,5 pour un secondaire. */
export function seriesParMuscle(seances, muscles) {
  const t = {};
  for (const s of seances) for (const x of s.ex) {
    const n = faites(x).length, m = muscles(x.n);
    if (!n || !m) continue;
    for (const k of m.principaux) t[k] = (t[k] || 0) + n;
    for (const k of m.secondaires) t[k] = (t[k] || 0) + n / 2;
  }
  return t;
}

/** Une ligne par semaine : la meilleure séance de l'exercice. */
export function semaines(nom, seances) {
  const m = new Map();
  for (const s of seances) for (const x of s.ex) {
    if (x.n !== nom) continue;
    const f = faites(x); if (!f.length) continue;
    const l = lundi(s.d), top = meilleure(nom, f), v = m.get(l);
    if (!v || mieux(nom, top, v.top)) m.set(l, { lundi: l, d: s.d, top, series: f });
  }
  return [...m.values()].sort((a, b) => a.lundi < b.lundi ? 1 : -1);
}

/** Durée en minutes. Si « Terminer » est touché plus de 30 min après la dernière série, on s'arrête à elle. */
export function duree(s, maintenant) {
  if (!s.t0) return null;
  const dernier = Math.max(s.t0, ...s.ex.flatMap(x => faites(x).map(y => y.t || 0)));
  return Math.max(1, Math.round(((maintenant - dernier > 18e5 ? dernier : maintenant) - s.t0) / 6e4));
}

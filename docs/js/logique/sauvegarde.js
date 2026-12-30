// Lecture d'une sauvegarde, nouvelle ou ancienne (« Copier mes données »). Tout est vérifié avant d'entrer.
import { SEANCES } from '../data/programme.js';
import { SEANCES_V1 } from '../data/ancien.js';
import { TECHNIQUE } from '../data/technique.js';
import { connu, relire, relireProgramme } from './programme.js';
import { ALIMENTS } from '../data/aliments.js';
import { MENUS, PAR_ID } from '../data/plats.js';
import { OBJECTIF_BASE, OBJECTIF_MIN, OBJECTIF_MAX } from './calories.js';
import { estDate } from './dates.js';
import { relireRessenti } from './bilan.js';
import { relireAjustement } from './coach.js';
import { RESERVES } from '../data/regles.js';
import { photosValides } from './photosCorps.js';

export const FORMAT = 'coach-2';
/** photos : seulement si la personne a dit oui. */
export const exporter = (R, photos) => JSON.stringify({ format: FORMAT, le: new Date().toISOString(), R, ...(photos?.length ? { photos } : {}) });

const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const nb = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b;
const plan = p => Array.isArray(p) && p.length === 7 ? p.map(x => SEANCES[x] ? x : '') : null;
const ping = p => Array.isArray(p) && p.length === 7 ? p.map(x => [1, 2, 3].includes(+x) ? +x : 0) : null;

function seance(k, v) {
  const m = k.match(/^s-(\d{4}-\d{2}-\d{2})-(\w+)$/);
  if (!m || !estDate(m[1]) || !SEANCES[m[2]] || !Array.isArray(v.ex)) return null;
  // Depuis le changement de programme, chaque exercice garde ce qui était prévu (p). Sans lui : premier programme.
  const prevus = v.ex.slice(0, 20).map(x => obj(x) ? relire(x.p, connu) : null), nouveau = prevus.length && prevus.every(Boolean);
  const prog = nouveau ? prevus : SEANCES_V1[m[2]].exercices;
  const o = { d: m[1], id: m[2], wk: nb(v.wk, 1, 12) ? v.wk : 1, ex: prog.map((e, i) => {
    const x = v.ex[i];
    const p = nouveau ? { p: e } : {};
    if (!obj(x) || !connu(x.n)) return { n: e.nom, s: [], ...p };
    // Saisie laissée en cours (b) : elle revient avec la séance.
    const b = obj(x.b) && nb(x.b.j, 0, 19) && nb(x.b.r, 1, 2000) ? { b: { j: Math.round(x.b.j), w: nb(x.b.w, 0, 2000) ? x.b.w : null, r: Math.round(x.b.r) } } : {};
    const q = RESERVES.some(([v]) => v === x.q) ? { q: x.q } : {}; // reps en réserve, si la question a eu une réponse
    return { n: x.n, ...p, ...b, ...q, s: (Array.isArray(x.s) ? x.s : []).slice(0, 20).map(y => {
      if (!obj(y)) return {};
      const s = {};
      if (nb(y.w, 0, 2000)) s.w = y.w;
      if (nb(y.r, 1, 2000)) s.r = Math.round(y.r);
      if (y.ok && s.r) { s.ok = 1; s.w ??= 0; }
      if (nb(y.t, 0, 1e14)) s.t = y.t;
      return s;
    }) };
  }) };
  if (v.done) o.done = 1;
  if (v.stop) o.stop = 1;
  if (!v.done && obj(v.cours) && nb(v.cours.i, 0, o.ex.length - 1)) o.cours = { i: Math.round(v.cours.i) };
  for (const c of ['t0', 'min']) if (nb(v[c], 0, 1e14)) o[c] = v[c];
  return o;
}
function repas(v) {
  const o = { e: {}, p: {} };
  for (const i of [0, 1, 2, 3]) {
    if (v.e?.[i]) o.e[i] = 1;
    if (Object.hasOwn(PAR_ID, v.p?.[i] ?? '')) o.p[i] = v.p[i];
    else if (v.sw?.[i] != null && MENUS[v.sw[i]]) o.p[i] = MENUS[v.sw[i]][i]; // ancien format : numéro du jour
  }
  return o;
}
function reglages(v) {
  const o = {};
  if (plan(v.plan)) o.plan = plan(v.plan);
  if (ping(v.ping)) o.ping = ping(v.ping);
  if (estDate(v.start)) o.start = v.start;
  const but = nb(v.kcal, 1000, 6000) ? v.kcal : nb(v.adj, -2000, 3000) ? OBJECTIF_BASE + v.adj : null;
  if (but) o.kcal = Math.max(OBJECTIF_MIN, Math.min(OBJECTIF_MAX, but));
  if (Array.isArray(v.fav)) o.fav = v.fav.filter(x => Object.hasOwn(PAR_ID, x));
  if (v.alterne) o.alterne = 1;
  if (Array.isArray(v.allegees)) o.allegees = [...new Set(v.allegees.filter(estDate))].sort().slice(-60);
  if (obj(v.pal)) o.pal = Object.fromEntries(Object.entries(v.pal).filter(([n, p]) => Object.hasOwn(TECHNIQUE, n) && nb(p, .25, 50)));
  const prog = relireProgramme(v.prog); if (Object.keys(prog).length) o.prog = prog;
  return o;
}
function verifier(k, v) {
  if (!obj(v)) return null;
  if (v.del) return /^[swfcpba]-[\w-]+$/.test(k) ? { del: 1 } : null;
  if (k === 'cfg') return reglages(v);
  if (k[0] === 's') return seance(k, v);
  if (/^a-[\w-]{1,36}$/.test(k)) return relireAjustement(v);
  const d = k.slice(2);
  if (!/^[wfcpb]-/.test(k) || !estDate(d)) return null;
  if (k[0] === 'w') return nb(v.v, 35, 200) ? { v: v.v } : null;
  if (k[0] === 'f') return repas(v);
  if (k[0] === 'b') return relireRessenti(v);
  if (k[0] === 'c') return obj(v.b) ? { b: Object.fromEntries(Object.entries(v.b).filter(([a]) => Object.hasOwn(ALIMENTS, a)).map(([a, x]) => [a, x ? 1 : 0])) } : null;
  return plan(v.plan) && ping(v.ping) ? { plan: plan(v.plan), ping: ping(v.ping) } : null;
}

/** Ce qu'il y a dans les données : séances avec au moins une série, et pesées. */
export function compter(R) {
  const l = Object.entries(R).filter(([, v]) => v && !v.del);
  return { seances: l.filter(([k, v]) => k.startsWith('s-') && v.ex?.some(x => x.s?.some(y => y?.ok))).length, pesees: l.filter(([k]) => k.startsWith('w-')).length };
}
export const memeCompte = (a, b) => a.seances === b.seances && a.pesees === b.pesees;

/** Lit le texte. Lève une erreur claire s'il est illisible. */
export function lire(texte) {
  let j;
  try { j = JSON.parse(String(texte).trim().replace(/^\uFEFF/, '')); } catch { throw new Error('Ce texte n’est pas une sauvegarde : il est incomplet ou modifié.'); }
  const src = obj(j) && obj(j.R) ? j.R : j;
  if (!obj(src)) throw new Error('Ce texte n’est pas une sauvegarde.');
  const ok = {}; let ignores = 0;
  for (const [k, v] of Object.entries(src)) {
    const p = verifier(k, v);
    if (p) ok[k] = { ...p, t: nb(v.t, 1, 1e14) ? v.t : 1 }; else ignores++;
  }
  const photos = obj(j.R) ? photosValides(j.photos) : [];
  if (!Object.keys(ok).length && !photos.length) throw new Error('Aucune donnée reconnue dans ce texte.');
  return { donnees: ok, ignores, photos };
}

/**
 * Garde, pour chaque élément, la version la plus récente.
 * Réglages : les deux versions se complètent, et le début du programme est la date la plus ancienne.
 */
export function fusionner(actuel, recu) {
  const nouveaux = {}; let deja = 0;
  for (const [k, v] of Object.entries(recu)) {
    const a = actuel[k];
    if (k === 'cfg' && a) {
      const [vieux, recent] = v.t > (a.t || 0) ? [a, v] : [v, a], debuts = [a.start, v.start].filter(Boolean).sort();
      nouveaux.cfg = { ...vieux, ...recent, ...(debuts[0] ? { start: debuts[0] } : {}) };
    } else if (!a || v.t > (a.t || 0)) nouveaux[k] = v; else deja++;
  }
  return { nouveaux, deja };
}

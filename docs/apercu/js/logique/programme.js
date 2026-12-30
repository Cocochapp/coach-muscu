// Règles du programme : prescription d'un exercice, durée estimée, séries par muscle, contrôle d'un programme modifié.
import { SEANCES } from '../data/programme.js';
import { SEANCES_V1, RETIRES } from '../data/ancien.js';
import { FICHES } from '../data/fiches.js';
import { nbSeries } from './progression.js';

export const MAX_EXERCICES = 7, MAX_SERIES = 8, MAX_REPS = 50;
/** Muscles d'un exercice, y compris abandonné. */
export const muscles = n => Object.hasOwn(FICHES, n) ? FICHES[n] : Object.hasOwn(RETIRES, n) ? RETIRES[n] : undefined;
export const connu = n => !!muscles(n);
export const propose = n => Object.hasOwn(FICHES, n);

/** Séries, reps, repos et alternative habituels d'un exercice de la bibliothèque. */
export function prescription(nom) {
  const tous = [SEANCES, SEANCES_V1].flatMap(p => Object.values(p).flatMap(s => s.exercices));
  const direct = tous.find(e => e.nom === nom); if (direct) return structuredClone(direct);
  const e = tous.find(x => x.alternative === nom);
  if (!e) return { nom, alternative: null, series: 3, min: 10, max: 12, repos: 90, palier: 2.5 };
  const { alt, ...base } = e; return { ...base, ...alt, nom, alternative: propose(e.nom) ? e.nom : null };
}
/** Ce qui est demandé pour l'exercice réellement fait : l'alternative peut avoir ses propres reps. */
export const applique = (p, nom) => nom === p.alternative && p.alt ? { ...p, ...p.alt } : p;

/** Minutes : 8 d'échauffement, 45 s par série, le repos entre les séries, 1 min pour changer d'exercice. */
export function dureeEstimee(exercices, semaine = 4) {
  const n = exercices.map(e => nbSeries(e.series, semaine)), fin = exercices.length - 1;
  const s = exercices.reduce((t, e, i) => t + n[i] * (45 + e.repos) + (i < fin ? 60 : -e.repos), 480);
  return Math.round(s / 60);
}
export const totalProgramme = prog => Object.values(prog).reduce((t, s) => t + s.exercices.reduce((a, e) => a + e.series, 0), 0);
/** Séries prévues par muscle et par semaine : 1 pour un muscle principal, 0,5 pour un secondaire. */
export function musclesProgramme(prog) {
  const t = {};
  for (const s of Object.values(prog)) for (const e of s.exercices) {
    const m = muscles(e.nom); if (!m) continue;
    for (const k of m.principaux) t[k] = (t[k] || 0) + e.series;
    for (const k of m.secondaires) t[k] = (t[k] || 0) + e.series / 2;
  }
  return t;
}

const entier = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const palier = v => typeof v === 'number' && v >= .25 && v <= 50;
/** Relit un exercice venu d'une sauvegarde. `accepte` dit quels noms sont permis. null s'il est abîmé. */
export function relire(e, accepte = propose) {
  if (!e || typeof e !== 'object' || !accepte(e.nom)) return null;
  if (!entier(e.series, 1, MAX_SERIES) || !entier(e.min, 1, MAX_REPS) || !entier(e.max, e.min, MAX_REPS) || !entier(e.repos, 10, 600) || !palier(e.palier)) return null;
  const o = { nom: e.nom, alternative: propose(e.alternative) ? e.alternative : null, series: e.series, min: e.min, max: e.max, repos: e.repos, palier: e.palier }, a = e.alt;
  if (a && entier(a.min, 1, MAX_REPS) && entier(a.max, a.min, MAX_REPS) && palier(a.palier)) o.alt = { min: a.min, max: a.max, palier: a.palier };
  return o;
}
/** Séances modifiées : { p1: [exercices], ... }. Une séance vide, trop longue ou abîmée est ignorée. */
export function relireProgramme(v) {
  const o = {};
  if (v && typeof v === 'object') for (const id of Object.keys(SEANCES)) {
    if (!Array.isArray(v[id]) || !v[id].length || v[id].length > MAX_EXERCICES) continue;
    const l = v[id].map(e => relire(e)); if (l.every(Boolean) && new Set(l.map(e => e.nom)).size === l.length) o[id] = l;
  }
  return o;
}

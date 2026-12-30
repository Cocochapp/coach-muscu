// La séance en cours. Chaque changement est enregistré tout de suite, même avant « Série terminée ».
import * as M from '../modele.js';
import { meta, poserMeta, poser, lireCle, filet, R } from '../stockage.js';
import * as Min from '../logique/minuteur.js';
import { faites, totalSeries, duree, meilleure, recordsBattus } from '../logique/suivi.js';
import { estPoidsDuCorps, estAssiste } from '../logique/progression.js';
import { iso, decaler } from '../logique/dates.js';

const garder = async (cle, s) => { const p = poser(cle, s); filet(cle); return p; };
const noter = async v => { const p = poserMeta(v), a = meta().actif; if (a) filet(a.cle); return p; };

/** { cle, s, i, j, corrige } ou null. */
export function enCours() {
  const a = meta().actif, r = a && lireCle(a.cle); if (!r || r.done) return null;
  return lire(a.cle, a.t);
}
export function lire(cle, t = 0) {
  const s = M.ouvrirSeance(cle), c = s.cours || {}, i = s.ex[c.i] ? c.i : Math.max(0, s.ex.findIndex((_, k) => !M.complet(s, k)));
  const corrige = c.j != null && !!s.ex[i].s[c.j]?.ok;
  return { cle, s, t, i, j: corrige ? c.j : prochaine(s, i), corrige };
}
export const prochaine = (s, i) => { for (let j = 0; ; j++) if (!s.ex[i].s[j]?.ok) return j; };
/** Ce qui est affiché : la saisie laissée telle quelle, sinon la série faite, sinon le conseil du jour. */
export function saisie({ cle, s, i, j }) {
  const x = s.ex[i], y = x.s[j], c = M.conseil(cle, s, i), avant = x.s[j - 1], b = x.b?.j === j ? x.b : null;
  return { conseil: c, w: b ? b.w : y?.ok ? y.w : avant?.ok ? avant.w : c.charge, r: b ? b.r : y?.ok ? y.r : avant?.ok && c.charge != null && avant.w !== c.charge ? avant.r : c.cibles[j] ?? c.cibles.at(-1) };
}
export const titreSerie = e => { const N = M.nbPrevues(e.s, e.i); return e.j < N ? `série ${e.j + 1} sur ${N}` : `série ${e.j + 1}, en plus`; };
export const toutFait = s => s.ex.every((_, k) => M.complet(s, k));

export async function commencer(id) {
  const cle = `s-${iso()}-${id}`, s = M.ouvrirSeance(cle); s.cours = { i: Math.max(0, s.ex.findIndex((_, k) => !M.complet(s, k))) }; delete s.done;
  await Promise.all([garder(cle, s), noter({ actif: { cle, t: Date.now() }, minuteur: null, premier: meta().premier || Date.now() })]); filet(cle);
}
const changer = async (e, f) => { f(e.s); e.s.cours ||= { i: e.i }; await Promise.all([garder(e.cle, e.s), meta().actif?.cle === e.cle ? noter({ actif: { cle: e.cle, t: Date.now() } }) : 0]); };
export const saisir = (e, v) => { const a = saisie(e); return changer(e, s => { s.ex[e.i].b = { j: e.j, w: a.w ?? null, r: a.r, ...v }; }); };
export const aller = (e, i, j = null) => changer(e, s => { s.cours = { i, ...(j != null ? { j } : {}) }; });

export async function valider(e, minuteur = true) {
  const { s, i, j, corrige } = e, x = s.ex[i], v = saisie(e), pdc = estPoidsDuCorps(x.n), avant = M.complet(s, i), t = Date.now();
  if (!pdc && v.w == null) return { manque: 'kg' };
  if (!v.r) return { manque: 'reps' };
  const passees = M.seances().filter(z => z.cle !== e.cle && z.d <= s.d), dejaRecord = recordsBattus(s, passees).find(r => r.nom === x.n);
  for (let q = 0; q < j; q++) x.s[q] ||= {};
  x.s[j] = { w: pdc ? 0 : v.w, r: v.r, ok: 1, ...(minuteur ? { t: corrige ? x.s[j].t || t : t } : x.s[j]?.t ? { t: x.s[j].t } : {}) }; delete x.b;
  if (minuteur) s.t0 ||= t;
  const plein = !avant && M.complet(s, i), suivant = plein ? [...s.ex.keys()].map(k => (i + 1 + k) % s.ex.length).find(k => !M.complet(s, k)) : i;
  s.cours = { i: suivant ?? i };
  const rec = recordsBattus(s, passees).find(r => r.nom === x.n), record = rec && (!dejaRecord || rec.nouveau.w !== dejaRecord.nouveau.w || rec.nouveau.r !== dejaRecord.nouveau.r) && meilleure(x.n, [rec.nouveau, x.s[j]]) === rec.nouveau && rec.nouveau.w === x.s[j].w && rec.nouveau.r === x.s[j].r ? rec : null;
  const fini = toutFait(s), repos = M.prescrit(s, i).repos;
  if (!await garder(e.cle, s)) return { echec: true };
  if (minuteur) {
    if (!M.reglages().start) await M.regler({ start: iso() });
    await noter({ actif: { cle: e.cle, t }, ...(corrige || fini && plein ? {} : { minuteur: Min.demarrer(repos, Date.now()) }) }); filet(e.cle);
  }
  return { ok: true, corrige, plein, exercice: i, record, fini, repos };
}
/** Reps en réserve après la dernière série. Toucher la même réponse l'enlève. */
export async function noterReserve(cle, i, q) { const s = M.ouvrirSeance(cle), x = s.ex[i]; if (!x) return; if (x.q === q) delete x.q; else x.q = q; await garder(cle, s); return x.q; }
export const annulerSerie = e => changer(e, s => { s.ex[e.i].s[e.j] = {}; delete s.ex[e.i].b; if (!M.complet(s, e.i)) delete s.ex[e.i].q; s.cours = { i: e.i }; });
export async function machinePrise(e) {
  const x = e.s.ex[e.i], p = x.p; if (faites(x).length || (x.n === p.nom && !p.alternative)) return false;
  await changer(e, s => { const z = s.ex[e.i]; z.n = z.n === p.nom ? p.alternative : p.nom; z.s = []; delete z.b; delete z.q; }); return true;
}
export const deplacer = (e, k, sens) => changer(e, s => {
  const l = k + sens; if (!s.ex[l]) return; const vise = s.ex[e.i]; [s.ex[k], s.ex[l]] = [s.ex[l], s.ex[k]]; s.cours = { i: s.ex.indexOf(vise) };
});
/** Termine. Les séries faites sont toujours gardées ; une séance sans aucune série disparaît. */
export async function terminer(e, abandon = false) {
  const { s, cle } = e; if (!totalSeries(s)) { await garder(cle, { del: 1 }); await noter({ actif: null, minuteur: null }); return false; }
  s.min = duree(s, Date.now()) ?? undefined; if (s.min == null) delete s.min;
  s.done = 1; if (abandon) s.stop = 1; delete s.cours; s.ex.forEach(x => { delete x.b; });
  await garder(cle, s); await noter({ actif: null, minuteur: null }); return true;
}
/** Correction d'une séance passée : elle ne redevient jamais « en cours ». */
export const nettoyer = async cle => { const r = R[cle]; if (r && !r.del && r.cours && meta().actif?.cle !== cle) { const s = structuredClone(r); delete s.cours; s.ex.forEach(x => { delete x.b; }); await garder(cle, totalSeries(s) ? s : { del: 1 }); } };

/** Ce qui change la prochaine fois, exercice par exercice. */
export function prochaineFois(s) {
  const wk = M.semaineActuelle(decaler(s.d, 7)); if (wk === 7) return { leger: true, liste: [] };
  return { leger: false, liste: s.ex.map((x, i) => ({ nom: x.n, c: faites(x).length ? M.conseil('', { ...s, wk }, i, decaler(s.d, 7)) : null })).filter(x => x.c && (x.c.sens === 'plus' || x.c.sens === 'moins') && !estPoidsDuCorps(x.nom)) };
}
export const EFFORT = (wk, derniere) => wk === 1 ? 'Arrête-toi quand il te reste 4 ou 5 reps' : wk === 2 ? 'Arrête-toi quand il te reste 3 ou 4 reps' : wk === 3 ? 'Arrête-toi quand il te reste 3 reps'
  : wk <= 6 ? 'Arrête-toi quand il te reste 2 ou 3 reps' : wk === 7 ? 'Semaine légère : garde 4 ou 5 reps' : wk <= 10 || !derniere ? 'Arrête-toi quand il te reste 2 reps' : 'Dernière série : garde 1 ou 2 reps';
/** « 7,5 kg × 13 », « 15 reps », « 20 kg d’aide × 8 ». */
export const enTexte = (n, y, kg) => estPoidsDuCorps(n) ? `${y.r} reps` : `${kg(y.w)} kg${estAssiste(n) ? ' d’aide' : ''} × ${y.r}`;
/** Plusieurs séries : « 30 kg × 9, 10, 8 », ou « 30 × 9, 32,5 × 8 » si la charge change. */
export const serieTexte = (n, l, kg) => estPoidsDuCorps(n) ? `${l.map(y => y.r).join(', ')} reps` : l.every(y => y.w === l[0].w) ? `${kg(l[0].w)} kg${estAssiste(n) ? ' d’aide' : ''} × ${l.map(y => y.r).join(', ')}` : l.map(y => `${kg(y.w)} × ${y.r}`).join(', ');

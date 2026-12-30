// Données dans IndexedDB, avec une copie en mémoire pour un affichage immédiat.
// Clés : s-date-séance, w-date (poids), f-date (repas), c-lundi (courses), p-lundi (semaine), b-lundi (ressenti du bilan), a-… (ajustement du coach), cfg (réglages), meta (cet appareil).
import { compter, memeCompte } from './logique/sauvegarde.js';
export const R = {};
let base = null;
const ecouteurs = [];
export const surErreur = f => ecouteurs.push(f);
const echec = e => { console.error(e); ecouteurs.forEach(f => f(e)); };

const ouvrir = (nom = globalThis.COACH_BASE || 'coach') => new Promise((ok, non) => {
  const q = indexedDB.open(nom, 1);
  q.onupgradeneeded = () => q.result.createObjectStore('r');
  q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error);
});
export async function charger() {
  try {
    base = await ouvrir();
    base.onclose = () => { base = null; };
    await new Promise((ok, non) => {
      const c = base.transaction('r').objectStore('r').openCursor();
      c.onsuccess = () => { const x = c.result; if (x) { R[x.key] = x.value; x.continue(); } else ok(); };
      c.onerror = () => non(c.error);
    });
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) { echec(e); }
}
export async function ecrire(paires) {
  Object.assign(R, paires);
  try {
    base ||= await ouvrir();
    await new Promise((ok, non) => {
      const t = base.transaction('r', 'readwrite');
      for (const [k, v] of Object.entries(paires)) t.objectStore('r').put(v, k);
      t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error);
    });
    return true;
  } catch (e) { base = null; echec(e); return false; }
}
export const poser = (k, v) => ecrire({ [k]: { ...v, t: Date.now() } });
export const cles = p => Object.keys(R).filter(k => k.startsWith(p) && !R[k].del).sort();
export const lireCle = k => R[k] && !R[k].del ? R[k] : null;
export const meta = () => R.meta || {};
export const poserMeta = v => ecrire({ meta: { ...meta(), ...v, t: Date.now() } });
export const aExporter = () => Object.fromEntries(Object.entries(R).filter(([k]) => k !== 'meta'));

/* ---------- filet de sécurité ---------- */
// Une copie immédiate des derniers changements : si l'iPhone ferme l'app avant la fin de l'écriture, rien n'est perdu.
const FILET = () => (globalThis.COACH_BASE || 'coach') + '-filet';
export function filet(cle) {
  try { const f = JSON.parse(localStorage.getItem(FILET()) || '{}'); f[cle] = R[cle]; f.meta = R.meta; for (const k of Object.keys(f)) if (k !== cle && k !== 'meta') delete f[k]; localStorage.setItem(FILET(), JSON.stringify(f)); } catch { /* la base reste la référence */ }
}
/** Au démarrage : reprend ce qui serait plus récent dans le filet que dans la base. */
export async function repecher() {
  try {
    const f = JSON.parse(localStorage.getItem(FILET()) || '{}'), n = {};
    for (const [k, v] of Object.entries(f)) if (v && (v.t || 0) > (R[k]?.t || 0)) n[k] = v;
    if (Object.keys(n).length) await ecrire(n);
    return Object.keys(n);
  } catch { return []; }
}

/* ---------- opérations protégées : copie avant, contrôle après, retour en arrière ---------- */
/** Ce qui est vraiment écrit sur le téléphone, relu à l'instant, sans passer par la mémoire. */
export async function relireBase() {
  const b = await ouvrir(), l = {};
  try { await new Promise((ok, non) => { const c = b.transaction('r').objectStore('r').openCursor(); c.onsuccess = () => { const x = c.result; if (x) { l[x.key] = x.value; x.continue(); } else ok(); }; c.onerror = () => non(c.error); }); } finally { b.close(); }
  return l;
}
/** Copie toutes les données dans la base à part, puis la relit pour être sûr qu'elle est bonne. */
export async function copier(nom) {
  const b = await ouvrir(COPIE()), v = { le: Date.now(), R: structuredClone(R) };
  try { await new Promise((ok, non) => { const t = b.transaction('r', 'readwrite'); t.objectStore('r').put(v, nom); t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error); }); } finally { b.close(); }
  const relue = await lireCopie(nom); if (!relue || !memeCompte(compter(relue.R), compter(R)) || Object.keys(relue.R).length !== Object.keys(R).length) throw new Error('copie incomplète');
  return v;
}
/** Remet exactement ce que contient la copie. */
export async function restaurer(avant) {
  for (const k of Object.keys(R)) delete R[k]; Object.assign(R, structuredClone(avant)); base ||= await ouvrir();
  await new Promise((ok, non) => { const t = base.transaction('r', 'readwrite'), r = t.objectStore('r'); r.clear(); for (const [k, v] of Object.entries(avant)) r.put(v, k); t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error); });
}
/**
 * Ajoute des données venues d'ailleurs. Rend { ok, compte } ; si ok est faux, tout est comme avant.
 * Lève une erreur si la copie de sécurité est impossible : dans ce cas rien n'a été touché.
 */
export async function ecrireProtege(nouveaux, nom) {
  const { R: avant } = await copier(nom), attendu = compter({ ...R, ...nouveaux }); let ok = false, compte = null;
  try { ok = await ecrire(nouveaux); const lu = await relireBase(); compte = compter(lu); ok = ok && memeCompte(compte, attendu) && [...Object.keys(avant), ...Object.keys(nouveaux)].every(k => k in lu); } catch { ok = false; }
  if (!ok) await restaurer(avant); return { ok, compte, attendu };
}
/**
 * Premier démarrage d'une nouvelle version : copie avant le moindre changement. À la fin du démarrage, suite() relit la base et compare.
 * Change VERSION_DONNEES à chaque mise à jour importante.
 */
export const VERSION_DONNEES = 'coach-automatique';
export async function avantMiseAJour() {
  if (meta().version === VERSION_DONNEES) return null;
  if (!Object.keys(R).some(k => k !== 'meta')) return async () => { await poserMeta({ version: VERSION_DONNEES }); return null; };
  const { R: avant } = await copier('maj'), attendu = compter(avant);
  return async () => {
    const lu = await relireBase().catch(() => ({})), compte = compter(lu), ok = memeCompte(compte, attendu) && Object.keys(avant).every(k => k in lu);
    if (!ok) await restaurer(avant); await poserMeta({ version: VERSION_DONNEES, maj: Date.now() }); return { ok, compte: attendu };
  };
}

/* ---------- copie d'avant la nouvelle version ---------- */
const COPIE = () => (globalThis.COACH_BASE || 'coach') + '-copie';
/** Copie toutes les données dans une base à part, une seule fois. Rien n'est lu ni changé dans la base d'origine. */
export async function copierAvant() {
  if (R.meta && 'copie' in R.meta) return false;
  if (!Object.keys(R).length) { await poserMeta({ copie: 0 }); return false; } // premier lancement : rien d'ancien à copier
  const b = await ouvrir(COPIE()), le = Date.now();
  await new Promise((ok, non) => { const t = b.transaction('r', 'readwrite'); t.objectStore('r').put({ le, R: structuredClone(R) }, 'avant'); t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error); });
  b.close(); await poserMeta({ copie: le }); return true;
}
export async function lireCopie(nom = 'avant') {
  try { const b = await ouvrir(COPIE()); const v = await new Promise((ok, non) => { const q = b.transaction('r').objectStore('r').get(nom); q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error); }); b.close(); return v || null; } catch { return null; }
}

// Données dans IndexedDB, avec une copie en mémoire pour un affichage immédiat.
// Clés : s-date-séance, w-date (poids), f-date (repas), c-lundi (courses), p-lundi (semaine), cfg (réglages), meta (cet appareil).
export const R = {};
let base = null;
const ecouteurs = [];
export const surErreur = f => ecouteurs.push(f);
const echec = e => { console.error(e); ecouteurs.forEach(f => f(e)); };

const ouvrir = () => new Promise((ok, non) => {
  const q = indexedDB.open('coach', 1);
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
export const poserMeta = v => ecrire({ meta: { ...meta(), ...v } });
export const aExporter = () => Object.fromEntries(Object.entries(R).filter(([k]) => k !== 'meta'));

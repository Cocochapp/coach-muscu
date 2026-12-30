// Photos de progression. Une base à part, sur ce téléphone seulement : aucune requête réseau n'est faite ici.
// Clé : date-vue. Valeur : { type, data (octets), t }. Seules les dates sont gardées en mémoire.
export const VUES_CORPS = { face: 'Face', profil: 'Profil', dos: 'Dos' };
const CLE = /^(\d{4}-\d{2}-\d{2})-(face|profil|dos)$/, nomBase = () => (globalThis.COACH_BASE || 'coach') + '-photos-corps';
let cles = [];
const ouvrir = () => new Promise((ok, non) => { const q = indexedDB.open(nomBase(), 1); q.onupgradeneeded = () => q.result.createObjectStore('r'); q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error); });
async function avec(mode, f) {
  const b = await ouvrir();
  try { return await new Promise((ok, non) => { const t = b.transaction('r', mode), q = f(t.objectStore('r')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => non(t.error); }); } finally { b.close(); }
}
/** Au démarrage : la liste, sans lire les images. */
export async function chargerPhotos() { try { cles = (await avec('readonly', o => o.getAllKeys())).filter(k => CLE.test(k)).sort(); } catch { cles = []; } }
/** [{ cle, d, vue }], de la plus ancienne à la plus récente. */
export const photosCorps = vue => cles.map(cle => { const m = CLE.exec(cle); return { cle, d: m[1], vue: m[2] }; }).filter(p => !vue || p.vue === vue);
export async function lirePhoto(cle) { const v = await avec('readonly', o => o.get(cle)); return v ? new Blob([v.data], { type: v.type }) : null; }
export async function garderPhoto(d, vue, blob) { const data = await blob.arrayBuffer(); await avec('readwrite', o => o.put({ type: 'image/jpeg', data, t: Date.now() }, `${d}-${vue}`)); await chargerPhotos(); }
export async function supprimerPhoto(cle) { await avec('readwrite', o => o.delete(cle)); await chargerPhotos(); }
export async function supprimerPhotos() { await avec('readwrite', o => o.clear()); await chargerPhotos(); }

/* ---------- sauvegarde, seulement sur demande ---------- */
const enBase64 = data => { const o = new Uint8Array(data); let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(s); };
export async function photosAExporter() { const l = []; for (const cle of cles) { const v = await avec('readonly', o => o.get(cle)); if (v) l.push({ cle, t: v.t, jpeg: enBase64(v.data) }); } return l; }
/** Ajoute les photos d'une sauvegarde. Une photo déjà là n'est remplacée que par une plus récente. */
export async function recevoirPhotos(l) {
  let n = 0;
  for (const p of l) {
    const la = cles.includes(p.cle) ? await avec('readonly', o => o.get(p.cle)) : null; if (la && la.t >= p.t) continue;
    let s; try { s = atob(p.jpeg); } catch { continue; } const data = Uint8Array.from(s, c => c.charCodeAt(0)); if (data[0] !== 0xff || data[1] !== 0xd8) continue;
    await avec('readwrite', o => o.put({ type: 'image/jpeg', data: data.buffer, t: p.t }, p.cle)); n++;
  }
  await chargerPhotos(); return n;
}

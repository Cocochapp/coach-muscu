// Six semaines inventées pour l'aperçu. Personne de réel : un profil simulé, dont deux exercices stagnent. Les dates sont recalées à l'ouverture.
import { simuler } from '../tests/simulation/simuler.mjs';
import { SEANCES } from '../docs/js/data/programme.js';
import { decaler } from '../docs/js/logique/dates.js';
const BLOQUES = ['Élévation latérale machine', 'Rowing assis poulie'];
const PROFIL = { avance: 3, depart: n => BLOQUES.includes(n) ? 2 : 5, force: (s, n) => BLOQUES.includes(n) ? (s > 1 ? .98 : 1) : 1 + .012 * s, ressenti: s => ({ e: [4, 3, 4, 4, 5, 4][s], z: 'non' }), poids: s => 75 + .1 * s, bruit: .3, match: s => s === 2 ? 5 : null, absent: (s, id) => s === 2 && id === 'p1' };
export function exemple() {
  const { etapes, seances, pesees, ajustements, ressentis } = simuler(PROFIL, { semaines: 6, graine: 1 }), fin = etapes.at(-1), e = fin.avant, R = {}, t = 1;
  const prog = Object.fromEntries(Object.entries(e.prog).filter(([id, l]) => JSON.stringify(l) !== JSON.stringify(SEANCES[id].exercices)));
  R.cfg = { start: decaler(etapes[0].l0, -21), plan: e.plan, ping: [0, 1, 0, 0, 0, 0, 0], kcal: e.kcal, fav: [], pal: {}, alterne: e.alterne, allegees: e.allegees, prog, t };
  for (const { cle, ...s } of seances) R[cle] = { ...s, min: 58 + s.ex.length, t };
  for (const p of pesees) R['w-' + p.d] = { v: p.v, t };
  for (const [l, r] of Object.entries(ressentis)) if (l !== fin.l0) R['b-' + l] = { ...r, t };
  for (let j = 0; j < 7; j++) R['f-' + decaler(fin.l0, j)] = { e: { 0: 1, 1: 1, ...(j % 3 ? { 2: 1 } : {}), 3: 1 }, p: {}, t };
  ajustements.filter(a => a.sem !== fin.l0).forEach((a, i) => { const { k, ...v } = a; R[`a-${a.d}-${String(i + 1).padStart(2, '0')}`] = { ...v, t }; });
  return { dernier: fin.l0, R };
}
/** Le fichier de l'aperçu : remplit la base une seule fois, puis ouvre l'app. */
export const fichier = () => { const { dernier, R } = exemple(); return `// Écrit par outils/apercu.mjs. Données inventées, pour montrer les bilans.
const DERNIER = '${dernier}', R = ${JSON.stringify(R)};
const jour = d => \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}-\${String(d.getDate()).padStart(2, '0')}\`;
const lundi = new Date(); lundi.setHours(12, 0, 0, 0); lundi.setDate(lundi.getDate() - (lundi.getDay() + 6) % 7 - 7);
const ecart = Math.round((lundi - new Date(DERNIER + 'T12:00:00')) / 864e5), recale = JSON.parse(JSON.stringify(R).replace(/\\d{4}-\\d{2}-\\d{2}/g, x => { const d = new Date(x + 'T12:00:00'); d.setDate(d.getDate() + ecart); return jour(d); }));
const base = await new Promise((ok, non) => { const q = indexedDB.open(globalThis.COACH_BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore('r'); q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error); });
await new Promise((ok, non) => { const t = base.transaction('r', 'readwrite'), r = t.objectStore('r'), n = r.count(); n.onsuccess = () => { if (!n.result) { for (const [k, v] of Object.entries(recale)) r.put(v, k); r.put({ accueil: 1, premier: Date.now(), sauvegarde: Date.now(), copie: 0, t: 1 }, 'meta'); } }; t.oncomplete = ok; t.onerror = () => non(t.error); });
base.close(); await import('./js/coach/app.js');
`; };

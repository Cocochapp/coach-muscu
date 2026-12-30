// Photos et animations : un seul bouton, gardées à part de l'app et jamais effacées par une mise à jour.
import { VIDEOS } from '../data/videos.js';
import { PHOTOS } from '../data/photos.js';
import { RACINE, $$ } from './base.js';
const TYPES = { mp4: 'video/mp4', jpg: 'image/jpeg' };
// Deux caches : l'ancienne version de l'app nettoie « coach-videos » et ne doit pas emporter les photos. Mêmes noms dans outils/sw.modele.js.
const LOTS = [['coach-photos', 'photos', PHOTOS], ['coach-videos', 'videos', VIDEOS]];
const TOUT = LOTS.flatMap(([cache, d, l]) => Object.entries(l).map(([f, { v, o }]) => ({ cache, url: `${RACINE}${d}/${f}?v=${v}`, o, type: TYPES[f.split('.').pop()] })));
export const etat = { possible: 'caches' in globalThis && 'serviceWorker' in navigator, su: false, manquants: [], cours: null, erreur: '' };

export async function verifier() {
  if (!etat.possible) return;
  try {
    const la = new Set((await Promise.all(LOTS.map(async ([c]) => (await (await caches.open(c)).keys()).map(r => r.url)))).flat());
    etat.manquants = TOUT.filter(f => !la.has(f.url)); etat.su = true;
  } catch { etat.possible = false; }
}
export const peindre = () => $$('.bloc-medias').forEach(e => { e.innerHTML = blocMedias(); });
export async function telecharger() {
  if (etat.cours) return; const l = [...etat.manquants], total = l.reduce((t, f) => t + f.o, 0); etat.erreur = ''; etat.cours = { fait: 0, total }; peindre();
  try {
    const file = [...l], ouvrier = async () => { for (let f; (f = file.shift());) {
      const r = await fetch(f.url, { cache: 'reload' }), b = r.status === 200 && await r.blob(); if (!b || b.size !== f.o) throw new Error('Fichier incomplet : ' + f.url);
      await (await caches.open(f.cache)).put(f.url, new Response(b, { headers: { 'Content-Type': f.type, 'Content-Length': String(b.size) } })); etat.cours.fait += f.o; peindre();
    } };
    const fins = await Promise.allSettled([1, 2, 3, 4].map(ouvrier)), rate = fins.find(x => x.reason); if (rate) throw rate.reason;
    const bons = new Set(TOUT.map(f => f.url)); // les anciennes versions partent une fois les nouvelles arrivées
    for (const [n] of LOTS) { const c = await caches.open(n); for (const k of await c.keys()) if (!bons.has(k.url)) await c.delete(k); }
  } catch (e) { console.warn(e); etat.erreur = e.name === 'QuotaExceededError' ? 'Pas assez d’espace libre sur le téléphone.' : 'Téléchargement interrompu. Vérifie le réseau, puis réessaie : ce qui est déjà téléchargé est gardé.'; }
  etat.cours = null; await verifier(); peindre();
}
const mo = o => Math.max(.1, o / 1e6).toFixed(1).replace('.', ',') + ' Mo', poids = l => mo(l.reduce((t, f) => t + f.o, 0));
export function blocMedias() {
  if (!etat.possible || !etat.su || !TOUT.length) return '';
  if (etat.cours) return `<p role="status">Téléchargement : ${mo(etat.cours.fait)} sur ${mo(etat.cours.total)}</p>`;
  if (!etat.manquants.length) return `<p class="gris">Photos et animations téléchargées (${poids(TOUT)}). Elles marchent sans réseau.</p>`;
  return `${etat.erreur ? `<p>${etat.erreur}</p>` : ''}<button class="fort" data-a="medias">Télécharger photos et animations, ${poids(etat.manquants)}</button><p class="gris">Pour les voir sans réseau. Le reste de l’app marche sans elles.</p>`;
}
export const ACTIONS = { medias: () => { telecharger(); } };

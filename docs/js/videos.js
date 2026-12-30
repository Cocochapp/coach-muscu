// Animations : gardées à part du reste de l'app, et seulement si on le demande.
import { VIDEOS } from './data/videos.js';
const CACHE = 'coach-videos';                       // même nom dans outils/sw.modele.js : jamais effacé par une mise à jour
const TYPES = { mp4: 'video/mp4', jpg: 'image/jpeg' };
export const adresse = f => `videos/${f}?v=${VIDEOS[f]?.v || 0}`;
export const etatVideos = { possible: 'caches' in globalThis && 'serviceWorker' in navigator, su: false, manquants: [], cours: null, erreur: '' };
const complete = f => new URL(adresse(f), document.baseURI).href;

export async function verifierVideos() {
  if (!etatVideos.possible) return;
  try {
    const la = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url));
    etatVideos.manquants = Object.keys(VIDEOS).filter(f => !la.has(complete(f))); etatVideos.su = true;
  } catch { etatVideos.possible = false; }
}
export async function telechargerVideos(change) {
  if (etatVideos.cours) return;
  const liste = [...etatVideos.manquants]; etatVideos.erreur = ''; etatVideos.cours = { fait: 0, total: liste.length }; change();
  try {
    const c = await caches.open(CACHE);
    for (const f of liste) {
      const r = await fetch(complete(f), { cache: 'reload' }), b = r.status === 200 && await r.blob();
      if (!b || b.size !== VIDEOS[f].o) throw new Error('Fichier incomplet : ' + f);
      await c.put(complete(f), new Response(b, { headers: { 'Content-Type': TYPES[f.split('.').pop()], 'Content-Length': String(b.size) } }));
      etatVideos.cours.fait++; change();
    }
    const bons = new Set(Object.keys(VIDEOS).map(complete));  // les anciennes versions partent une fois les nouvelles arrivées
    for (const k of await c.keys()) if (!bons.has(k.url)) await c.delete(k);
  } catch (e) {
    console.warn(e); etatVideos.erreur = e.name === 'QuotaExceededError' ? 'Pas assez d’espace libre sur le téléphone.' : 'Téléchargement interrompu. Vérifie le réseau, puis réessaie : ce qui est déjà téléchargé est gardé.';
  }
  etatVideos.cours = null; await verifierVideos(); change();
}
const mo = f => (Math.max(.1, f.reduce((s, x) => s + VIDEOS[x].o, 0) / 1e6)).toFixed(1).replace('.', ',') + ' Mo';
export function blocVideos() {
  const e = etatVideos, n = Object.keys(VIDEOS).length; if (!e.possible || !e.su || !n) return '';
  if (e.cours) return `<p class="doux" role="status">Téléchargement des animations : ${e.cours.fait} fichier${e.cours.fait > 1 ? 's' : ''} sur ${e.cours.total}</p>`;
  if (!e.manquants.length) return `<p class="doux">Animations téléchargées, lisibles sans réseau (${mo(Object.keys(VIDEOS))}).</p>`;
  return `${e.erreur ? `<p class="info alerte">${e.erreur}</p>` : ''}<button class="large" data-a="videos">Télécharger les animations (${mo(e.manquants)})</button><p class="doux">Pour les voir sans réseau. Le reste de l’app marche sans elles.</p>`;
}
/** Lecture automatique, étiquette du bouton Pause toujours juste, message si la vidéo manque. */
export function brancherVideo(page) {
  const v = page.querySelector('.film video'); if (!v) return;
  const f = v.closest('.film'), b = f.querySelector('[data-a=pause]'), dire = () => { b.textContent = v.paused ? 'Lecture' : 'Pause'; };
  v.muted = true; v.addEventListener('play', dire); v.addEventListener('pause', dire);
  v.addEventListener('error', () => { f.classList.add('absente'); }); v.addEventListener('loadeddata', () => { f.classList.remove('absente'); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.autoplay = false; v.pause(); dire(); } else v.play().catch(dire);
}

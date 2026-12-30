// Généré par outils/construire.mjs : ne pas modifier docs/sw.js à la main.
const VERSION = '7aaca0b3e4';
const FICHIERS = [
  "./",
  "ancienne/css/app.css",
  "ancienne/index.html",
  "ancienne/js/app.js",
  "ancienne/js/appareil.js",
  "ancienne/js/data/aliments.js",
  "ancienne/js/data/ancien.js",
  "ancienne/js/data/fiches.js",
  "ancienne/js/data/plats.js",
  "ancienne/js/data/programme.js",
  "ancienne/js/data/technique.js",
  "ancienne/js/data/videos.js",
  "ancienne/js/dessin.js",
  "ancienne/js/logique/calories.js",
  "ancienne/js/logique/dates.js",
  "ancienne/js/logique/minuteur.js",
  "ancienne/js/logique/nombres.js",
  "ancienne/js/logique/programme.js",
  "ancienne/js/logique/progression.js",
  "ancienne/js/logique/sauvegarde.js",
  "ancienne/js/logique/semaine.js",
  "ancienne/js/logique/suivi.js",
  "ancienne/js/modele.js",
  "ancienne/js/stockage.js",
  "ancienne/js/videos.js",
  "ancienne/js/vues/accueil.js",
  "ancienne/js/vues/commun.js",
  "ancienne/js/vues/fiches.js",
  "ancienne/js/vues/programme.js",
  "ancienne/js/vues/repas.js",
  "ancienne/js/vues/seance.js",
  "ancienne/js/vues/semaine.js",
  "ancienne/js/vues/suivi.js",
  "css/coach.css",
  "icones/icone-180.png",
  "icones/icone-192.png",
  "icones/icone-512.png",
  "icones/repos.jpg",
  "js/ajustements.js",
  "js/appareil.js",
  "js/coach/accueil.js",
  "js/coach/app.js",
  "js/coach/base.js",
  "js/coach/bilan.js",
  "js/coach/chrono.js",
  "js/coach/corps.js",
  "js/coach/echauffement.js",
  "js/coach/encours.js",
  "js/coach/fiches.js",
  "js/coach/medias.js",
  "js/coach/progres.js",
  "js/coach/repas.js",
  "js/coach/seance.js",
  "js/data/aliments.js",
  "js/data/ancien.js",
  "js/data/credits.js",
  "js/data/fiches.js",
  "js/data/photos.js",
  "js/data/plats.js",
  "js/data/programme.js",
  "js/data/recettes.js",
  "js/data/regles.js",
  "js/data/technique.js",
  "js/data/videos.js",
  "js/dessin.js",
  "js/logique/bilan.js",
  "js/logique/calories.js",
  "js/logique/coach.js",
  "js/logique/conseil.js",
  "js/logique/dates.js",
  "js/logique/echauffement.js",
  "js/logique/minuteur.js",
  "js/logique/nombres.js",
  "js/logique/photosCorps.js",
  "js/logique/programme.js",
  "js/logique/progression.js",
  "js/logique/sauvegarde.js",
  "js/logique/semaine.js",
  "js/logique/suivi.js",
  "js/modele.js",
  "js/photosCorps.js",
  "js/stockage.js",
  "manifest.webmanifest",
  "polices/archivo.woff2",
  "precedente/css/coach.css",
  "precedente/index.html",
  "precedente/js/ajustements.js",
  "precedente/js/appareil.js",
  "precedente/js/coach/accueil.js",
  "precedente/js/coach/app.js",
  "precedente/js/coach/base.js",
  "precedente/js/coach/bilan.js",
  "precedente/js/coach/chrono.js",
  "precedente/js/coach/corps.js",
  "precedente/js/coach/echauffement.js",
  "precedente/js/coach/encours.js",
  "precedente/js/coach/fiches.js",
  "precedente/js/coach/medias.js",
  "precedente/js/coach/progres.js",
  "precedente/js/coach/repas.js",
  "precedente/js/coach/seance.js",
  "precedente/js/data/aliments.js",
  "precedente/js/data/ancien.js",
  "precedente/js/data/credits.js",
  "precedente/js/data/fiches.js",
  "precedente/js/data/photos.js",
  "precedente/js/data/plats.js",
  "precedente/js/data/programme.js",
  "precedente/js/data/recettes.js",
  "precedente/js/data/regles.js",
  "precedente/js/data/technique.js",
  "precedente/js/data/videos.js",
  "precedente/js/dessin.js",
  "precedente/js/logique/bilan.js",
  "precedente/js/logique/calories.js",
  "precedente/js/logique/coach.js",
  "precedente/js/logique/conseil.js",
  "precedente/js/logique/dates.js",
  "precedente/js/logique/echauffement.js",
  "precedente/js/logique/minuteur.js",
  "precedente/js/logique/nombres.js",
  "precedente/js/logique/photosCorps.js",
  "precedente/js/logique/programme.js",
  "precedente/js/logique/progression.js",
  "precedente/js/logique/sauvegarde.js",
  "precedente/js/logique/semaine.js",
  "precedente/js/logique/suivi.js",
  "precedente/js/modele.js",
  "precedente/js/photosCorps.js",
  "precedente/js/stockage.js"
];
const CACHE = 'coach-app-' + VERSION;
const VIDEOS = 'coach-videos', PHOTOS = 'coach-photos'; // remplis par le bouton de téléchargement, gardés d'une version à l'autre

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))
));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('coach-app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'activer') self.skipWaiting();
  if (e.data === 'etat') e.waitUntil((async () => {
    const c = await caches.open(CACHE), la = await Promise.all(FICHIERS.map(f => c.match(f)));
    e.ports[0].postMessage({ pret: la.every(Boolean), nb: la.filter(Boolean).length, total: FICHIERS.length, version: VERSION });
  })());
});
/** Safari demande les vidéos par morceaux : sans réponse 206, il refuse de les lire. */
async function morceau(r, demande) {
  const b = await r.blob(), n = b.size, m = /^bytes=(\d*)-(\d*)$/.exec(demande.trim());
  if (!m || (!m[1] && !m[2])) return new Response(b, { headers: r.headers });
  const de = m[1] ? +m[1] : Math.max(0, n - +m[2]), a = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (de > a) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(b.slice(de, a + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': r.headers.get('Content-Type'), 'Content-Range': `bytes ${de}-${a}/${n}`, 'Content-Length': String(a - de + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/apercu/')) return; // l'aperçu reste en ligne, à part
  e.respondWith((async () => {
    if (u.pathname.includes('/photos/')) return (await (await caches.open(PHOTOS)).match(u.href)) || fetch(e.request);
    if (u.pathname.includes('/videos/')) {
      const v = await (await caches.open(VIDEOS)).match(u.href), d = e.request.headers.get('range');
      return !v ? fetch(e.request) : d ? morceau(v, d) : v;
    }
    const c = await caches.open(CACHE);
    const r = await c.match(e.request.mode !== 'navigate' ? e.request : u.pathname.includes('/ancienne/') ? 'ancienne/index.html' : u.pathname.includes('/precedente/') ? 'precedente/index.html' : './', { ignoreSearch: true });
    return r || fetch(e.request);
  })());
});

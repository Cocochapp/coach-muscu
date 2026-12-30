// Généré par outils/construire.mjs : ne pas modifier docs/sw.js à la main.
const VERSION = '__VERSION__';
const FICHIERS = __FICHIERS__;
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

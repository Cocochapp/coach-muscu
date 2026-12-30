// Généré par outils/construire.mjs : ne pas modifier docs/sw.js à la main.
const VERSION = '__VERSION__';
const FICHIERS = __FICHIERS__;
const CACHE = 'coach-app-' + VERSION;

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
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const r = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return r || fetch(e.request);
  })());
});

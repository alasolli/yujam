// Verkko ensin, jotta uusi versio näkyy heti; ilman verkkoa peli tulee välimuistista.
const CACHE = 'yujam-28';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', ...['ai', 'audio', 'characters', 'demo', 'input', 'main', 'poster', 'render', 'rig', 'sim', 'teams', 'tuning'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('yujam-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith(fetch(e.request, own ? { cache: 'no-cache' } : undefined).then((r) => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: own }).then((r) => r || Response.error())));
});

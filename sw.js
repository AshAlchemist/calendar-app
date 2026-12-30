// Сначала сеть мимо всех кэшей; сохранённая копия нужна только без интернета.
const CACHE = 'calendar-offline', WAIT = 6000;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png'].map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/version.json')) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), stop = new AbortController();
    const saved = await cache.match(key), timer = saved && setTimeout(() => stop.abort(), WAIT);
    try {
      const r = await fetch(page ? './?t=' + Date.now() : e.request.url, { cache: 'no-store', signal: stop.signal });
      if (r.ok) { const copy = r.clone(); e.waitUntil(cache.put(key, copy).catch(() => { })); return r }
      return saved || r;
    } catch (err) { if (saved) return saved; throw err } finally { clearTimeout(timer) }
  })());
});

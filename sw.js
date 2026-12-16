// tools/script-editor/mobile-standalone/sw.js
// 可选的离线外壳：让「添加到主屏幕」后在完全断网时也能打开页面。
// 只缓存本站的页面文件；不碰 GitHub 接口和 /api/。不传这个文件也能用，只是断网时打不开页面（已写的稿子仍在 IndexedDB 里）。
const CACHE = 'aster-mobile-shell-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch {
      const c = await caches.open(CACHE);
      return (await c.match(req, { ignoreSearch: true }))
        || (await c.match(new URL('./index.html', self.registration.scope).href))
        || (await c.match(self.registration.scope))
        || Response.error();
    }
  })());
});

/* Kitty 减脂小厨房 · Service Worker：离线缓存
 * 页面（导航请求）网络优先，断网或被拒绝访问时用缓存；静态资源缓存优先。
 * 更新代码后把 CACHE 版本号 +1 即可让用户拿到新版本。 */
const CACHE = 'kitty-kitchen-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    const fromCache = () => caches.match('./index.html').then(r => r || caches.match('./'));
    e.respondWith(
      fetch(req)
        .then(res => {
          // 403（分享码过期）/ 5xx 时不覆盖缓存，改用缓存的页面，保证主屏幕图标总能打开
          if (!res.ok) return fromCache().then(r => r || res);
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(fromCache)
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});

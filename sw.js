// Sweet Closet Service Worker —— 离线可玩
// 策略：代码网络优先（更新即时生效），图片缓存优先（体积大、可离线）
const CACHE = 'sweet-closet-v17';
const CORE = [
  './', './index.html', './style.css', './client.js',
  './src/doll.js', './src/wardrobe3d.js', './src/challenges.js', './src/scoring.js', './src/audio.js',
  './src/daily.js', './src/gacha.js', './src/collection.js', './src/studio.js',
  './manifest.webmanifest', './assets/icon.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isCode = /\.(?:html|css|js|mjs|json|webmanifest)$/.test(url.pathname);
  if (isCode) {
    // 代码：网络优先，失败回落缓存
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
  } else {
    // 图片等静态资源：缓存优先
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }))
    );
  }
});

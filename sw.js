// __BUILD__ is stamped on every deploy (netlify.toml), so no manual bump is needed.
const CACHE_NAME = 'pureline-__BUILD__';
const ASSETS = [
  './', './index.html', './manifest.json', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png',
  './css/greenkeeper.css', './css/app.css',
  './js/app.js', './js/store.js', './js/drills.js', './js/analysis.js', './js/hands.js', './js/pose.js',
  './js/overlay.js', './js/demo.js', './js/coach.js', './js/plan.js', './js/greenkeeper.js', './js/drillart.js',
  './js/body.js', './js/fitness.js', './js/fitness-data.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('pureline-') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first for the app shell so updates land immediately; cached copy
// when offline. The AI coach endpoint is never cached.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).pathname.startsWith('/api/')) return;
  event.respondWith(
    (new URL(req.url).origin === self.location.origin ? fetch(req, { cache: 'no-store' }) : fetch(req)).then((res) => {
      if (res && res.ok && new URL(req.url).origin === self.location.origin) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req))
  );
});

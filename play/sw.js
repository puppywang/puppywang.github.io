/* Btuu Bunny: Number Hop service worker: offline play.
 * Network first, cache as the offline fallback.
 * Bump CACHE on every release so old files are dropped. */
const CACHE = 'hop-3.2.0';
const CORE = ['./', './index.html', './game.js?v=3.2.0', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', '/favicon.svg'];

const ART = ['festival','props','islands','terrain','meadow','forest','cavern','clouds','tower','extras']
  .map(name => './art-v2/' + name + '.webp');
ART.push(...['laguna','railway','clocktown','bakery','lantern','archipelago'].map(name=>'./art-v3/'+name+'.webp'));
const VOICES = [
  './voice-v31/zh-festival.js','./voice-v31/en-festival.js',
  './voice-v3/zh-voyage.js', './voice-v3/en-voyage.js',
  ...['friends','numbers','sums'].map(name => './voice-v21/en-' + name + '.js'),
  ...['friends','numbers','sums','more','less','missing'].map(name => './voice-v22/zh-' + name + '.js')
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...CORE, ...ART, ...VOICES])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('hop-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Network first, so players always get the newest build when online; cached copy when offline.
  e.respondWith(caches.open(CACHE).then(async cache => {
    const key = req.mode === 'navigate' ? './' : req;
    if (/\/(art-v2|art-v3|voice-v21|voice-v22|voice-v3|voice-v31)\//.test(new URL(req.url).pathname)) {
      const hit = await cache.match(req);
      if (hit) return hit;
    }
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(key, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(key, { ignoreSearch: true })) || new Response('Offline', { status: 503 });
    }
  }));
});

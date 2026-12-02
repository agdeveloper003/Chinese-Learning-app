/* Mò service worker: offline app shell + runtime cache for the character data, the HSK 2+ courses and the dialogues.
   Bump VERSION whenever app files change (keep it in sync with app.js). */
const VERSION = '1.7.4';
const SHELL = `mo-shell-${VERSION}`;
const DATA = 'mo-data-v1';
const SHELL_FILES = [
  './', 'index.html', 'styles.css', 'i18n.js', 'core.js', 'app.js',
  'data/course.js', 'data/tones.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mo-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* Large character data (catalogue + stroke shards): cache on first use, then serve from cache.
     The catalogue URL carries the app version (?v=), so a new release fetches it again; the copy of an
     older version is kept only as the offline fallback and replaced once the new one arrives. */
  if (/\/data\/(characters\.js|strokes\/)/.test(url.pathname)) {
    e.respondWith(caches.open(DATA).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) {
          for (const old of await c.keys(req, { ignoreSearch: true })) await c.delete(old);
          await c.put(req, res.clone());
        }
        return res;
      } catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || Response.error();
      }
    }));
    return;
  }

  /* Courses of HSK 2 and above (data/course-hsk{N}.js) and the dialogues (data/dialogues.js), loaded on demand: network first, like the
     shell, so a rebuilt course arrives at once; the copy kept in the data cache works offline. */
  if (/\/data\/(course-hsk\d+|dialogues)\.js$/.test(url.pathname)) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(DATA).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.open(DATA).then(c => c.match(req, { ignoreSearch: true })).then(hit => hit || Response.error())));
    return;
  }

  /* App shell: network first (so updates arrive), cache as fallback when offline. */
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

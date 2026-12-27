// Saves the hub and Math Quest for offline use. Newer files are used whenever there is a connection.
const C = 'familyhub-v18', FILES = ['./', 'index.html', 'hub.css', 'hub.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'chores/care.css', 'chores/care.js', 'chores/today.js', 'chores/chores.css', 'chores/chores.js', 'chores/logic.js', 'chores/sheets.css', 'chores/sheets.js', 'chores/themes.js', 'plan/events.js', 'plan/plan.js', 'plan/plan.css', 'math/', 'math/index.html', 'math/game.css', 'math/game.js', 'math/art.js', 'math/skills.js', 'chess/', 'chess/index.html', 'chess/engine.js', 'chess/levels.js', 'chess/app.js',
  ...['base.css', 'store.js', 'cloud.js', 'privacy.js', 'lock.js', 'lock.css', 'unlock.js', 'config.js', 'firebase-bundle.js', 'qrcode.js', 'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2', 'fonts/baloo-2-latin-600-normal.woff2', 'fonts/baloo-2-latin-800-normal.woff2'].map(f => 'shared/' + f)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))); self.skipWaiting(); });
// Only this app's old caches are removed. Other apps at the same web address keep theirs.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('familyhub-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(C), net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }); net.catch(() => {});
    const old = await c.match(e.request, {ignoreSearch: true}); if (!old) return net;
    return Promise.race([net, new Promise(r => setTimeout(r, 2500, old))]).then(r => r.ok ? r : old).catch(() => old); })()); });

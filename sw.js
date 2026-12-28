// Super hockey game: saves the game on the device so it starts without internet.
// This file must lie next to index.html. With internet the newest version is always used.
const CACHE = 'super-hockey-game', KEY = 'game';
const PAGE = new URL(self.location.href).searchParams.get('p') || './';

async function save(res) {   // only a complete copy of the game replaces the saved one
    if (!res || !res.ok) return false;
    const html = await res.text();
    if (!html.includes('id="pause-screen"') || !html.includes('</html>')) return false;
    await (await caches.open(CACHE)).put(new URL(KEY, self.registration.scope).href, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    return true;
}
const saved = async () => (await caches.open(CACHE)).match(new URL(KEY, self.registration.scope).href);

self.addEventListener('install', e => e.waitUntil(fetch(PAGE, { cache: 'no-cache' }).then(save).then(ok => { if (!ok) throw new Error('not saved'); return self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
    if (e.request.mode !== 'navigate' || new URL(e.request.url).pathname !== new URL(PAGE, self.location.href).pathname) return;
    const net = fetch(e.request);
    e.waitUntil(net.then(r => save(r.clone())).catch(() => {}));
    const wait = new Promise(done => setTimeout(done, 4000));   // a very slow connection: start the saved game instead
    e.respondWith(Promise.race([net.then(r => (r.ok ? r : null)).catch(() => null), wait]).then(async r => r || (await saved()) || net));
});

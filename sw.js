// The network remains authoritative. Only pages explicitly saved by this reader
// can be opened offline. Do not cache requests to third-party services.
const shell = 'candy-shell-v1';
self.addEventListener('install', event => {
    event.waitUntil(caches.open(shell).then(cache => cache.add('/offline.html')));
});
self.addEventListener('activate', event => {
    event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return;
    const navigation = request.mode === 'navigate';
    if (!navigation && !['style','script','image','font'].includes(request.destination)) return;
    event.respondWith(fetch(request).catch(async () => {
        const saved = await caches.match(navigation ? url.pathname : request);
        if (saved) return saved;
        if (navigation) return caches.match('/offline.html');
        return Response.error();
    }));
});

self.addEventListener('install', event => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()); });
const prefix = new URL(self.registration.scope).pathname;
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.headers.has('range')) return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(prefix)) return;
  const entry = assets[url.pathname.slice(prefix.length)];
  if (!Array.isArray(entry)) return;
  const [type, encoded] = entry;
  const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
  event.respondWith(new Response(bytes, {headers: {'Content-Type':type, 'Cache-Control':'public,max-age=31536000,immutable'}}));
});

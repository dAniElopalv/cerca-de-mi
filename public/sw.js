// Service worker de Cerca de Mí: shell offline, estáticos cache-first e imágenes stale-while-revalidate.
const VERSION = 'cdm-v1';
const SHELL = ['/', '/manifest.json', '/favicon.svg', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function cacheable(response) {
  return response && (response.ok || response.type === 'opaque');
}

async function put(request, response) {
  if (!cacheable(response)) return response;
  const cache = await caches.open(VERSION);
  await cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Nunca cachear escrituras, peticiones autenticadas ni la API de Supabase (auth, rest, functions, storage privado).
  if (request.method !== 'GET' || request.headers.has('Authorization')) return;
  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return;
  if (/\/(auth|rest|functions|realtime)\/v1\//.test(url.pathname)) return;
  const sameOrigin = url.origin === self.location.origin;

  if (request.mode === 'navigate' && sameOrigin) {
    // Network-first: el HTML siempre apunta a los bundles más recientes; sin red, el shell en cache.
    event.respondWith(
      fetch(request)
        .then((response) => (response.ok ? put('/', response) : response))
        .catch(() => caches.match('/')),
    );
    return;
  }

  if (
    sameOrigin &&
    (url.pathname.startsWith('/_expo/') ||
      url.pathname.startsWith('/assets/') ||
      SHELL.includes(url.pathname))
  ) {
    // Bundles y assets llevan hash en el nombre: cache-first.
    event.respondWith(
      caches
        .match(request)
        .then((hit) => hit || fetch(request).then((response) => put(request, response))),
    );
    return;
  }

  if (request.destination === 'image' || /\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname)) {
    // Imágenes y teselas: stale-while-revalidate.
    event.respondWith(
      caches.match(request).then((hit) => {
        const network = fetch(request)
          .then((response) => put(request, response))
          .catch(() => hit);
        if (hit) event.waitUntil(network);
        return hit || network;
      }),
    );
  }
});

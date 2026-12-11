/* ContaVisión: guarda la app en el teléfono para que funcione sin señal (en terreno).
   - La app (esta carpeta): primero internet, para tener siempre la última versión; sin señal, la copia guardada.
   - La librería de la IA (versión fija en cdn.jsdelivr.net): se guarda la primera vez y se usa siempre.
   - El modelo de la IA lo guarda la propia librería (caché "transformers-cache"). */
const APP = 'cv-app-1', LIB = 'cv-lib-1';
const CORE = ['index.html', 'manifest.json'];
const EXTRA = ['icon-192.png', 'icon-512.png', 'icon-maskable.png'];   // si el servidor los redirige y fallan, no importa

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP)
    .then(c => c.addAll(CORE).then(() => Promise.all(EXTRA.map(f => c.add(f).catch(() => {})))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('cv-') && k !== APP && k !== LIB).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) {
    e.respondWith(fetch(r).then(async res => {
      if (res.ok) {
        const cp = res.clone();
        // solo se guarda la app de verdad (no una página de aviso del servidor que la aloja)
        const html = (res.headers.get('content-type') || '').includes('text/html');
        if (!html || (await cp.clone().text()).includes('id="segScene"')) caches.open(APP).then(c => c.put(r, cp));
      }
      return res;
    }).catch(() => caches.open(APP).then(c => c.match(r, { ignoreSearch: true })
      .then(m => m || (r.mode === 'navigate' ? c.match('index.html') : Response.error())))));
    return;
  }
  if (/(^|\.)(huggingface\.co|hf\.co)$/.test(u.hostname)) {
    // modelo de la IA: sin señal, lo guardado; si un archivo opcional nunca existió, se responde "no está" en vez de fallar
    e.respondWith(fetch(r).catch(() => caches.match(r).then(m => m || new Response('', { status: 404 }))));
    return;
  }
  if (u.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.open(LIB).then(async c => {
      const m = await c.match(r);
      if (m) return m;
      const res = await fetch(r);
      if (res.ok) c.put(r, res.clone());
      return res;
    }));
  }
});

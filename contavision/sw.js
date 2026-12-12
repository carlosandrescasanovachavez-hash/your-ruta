/* ContaVisión: guarda la app en el teléfono para que funcione sin señal (en terreno).
   - La app (esta carpeta, con General y el módulo salmonideos/): primero internet, para tener siempre
     la última versión; sin señal, la copia guardada.
   - La librería de la IA (versión fija en cdn.jsdelivr.net): se guarda la primera vez y se usa siempre.
   - El modelo de la IA lo guarda la propia librería (caché "transformers-cache"). */
const APP = 'cv-app-2', LIB = 'cv-lib-1';
const CORE = ['index.html', 'manifest.json'];
const EXTRA = ['icon-192.png', 'icon-512.png', 'icon-maskable.png',   // si el servidor los redirige y fallan, no importa
  // módulo Salmonídeos (se guarda también, para que funcione sin señal aunque no se haya abierto antes)
  'salmonideos/index.html', 'salmonideos/css/sal.css', 'salmonideos/modelos/registro.json',
  ...['app', 'banco', 'conteo-clasico', 'conteo-worker', 'correcciones', 'modelo', 'visor'].map(f => `salmonideos/js/${f}.js`)];
// páginas reales de ContaVisión (no una página de aviso del servidor que la aloja)
const esApp = t => t.includes('id="segScene"') || t.includes('name="contavision-app"');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP)
    .then(c => c.addAll(CORE).then(() => Promise.all(EXTRA.map(f => guardar(c, f).catch(() => {})))))
    .then(() => self.skipWaiting()));
});
async function guardar(c, f) {
  const res = await fetch(f, { cache: 'reload' });
  if (!res.ok) return;
  if ((res.headers.get('content-type') || '').includes('text/html') && !esApp(await res.clone().text())) return;
  await c.put(f, res);
}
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
        if (!html || esApp(await cp.clone().text())) caches.open(APP).then(c => c.put(r, cp));
      }
      return res;
    }).catch(() => caches.open(APP).then(c => c.match(r, { ignoreSearch: true })
      .then(m => m || (r.mode === 'navigate'
        ? c.match(u.pathname.includes('/salmonideos/') ? 'salmonideos/index.html' : 'index.html')
        : Response.error())))));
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

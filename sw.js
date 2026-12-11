/* Your Ruta — funcionamiento sin internet.
   Solo atiende los archivos de esta app; el resto de las carpetas del sitio no se tocan. */
const CACHE='yourruta-v1';
const APP=['./','./index.html','./manifest.json','./qr-your-ruta.png','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
const LIBS=['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all([c.addAll(APP),...LIBS.map(u=>c.add(new Request(u,{mode:'cors'})).catch(()=>{}))])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('yourruta-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url),base=new URL('./',self.registration.scope);
  const own=APP.map(p=>new URL(p,base).href);
  if(own.includes(url.href.split('?')[0])||(req.mode==='navigate'&&url.href===base.href)){
    // la app: primero internet (para recibir las mejoras), si no hay, la copia guardada
    e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));return r}).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));
  }else if(LIBS.includes(url.href)){
    e.respondWith(caches.match(req).then(r=>r||fetch(req)));
  }
});

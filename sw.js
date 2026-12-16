// Guarda la app en el celu para que abra rápido y el detector no se descargue cada vez.
const CACHE = 'kinect-casero-v2';
const BASICO = ['./', 'index.html', 'css/app.css', 'js/main.js', 'js/instalar.js', 'manifest.webmanifest', 'img/icono-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICO)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const pesado = /\/(vendor|models)\//.test(req.url);
  if (pesado) {
    // detector y modelo: de la memoria si ya están, si no se bajan y se guardan
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    })));
  } else {
    // el resto: primero internet (para tener siempre lo último), si no hay, lo guardado
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  }
});

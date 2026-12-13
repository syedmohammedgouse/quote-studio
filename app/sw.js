// Offline cache. Bump VERSION on every deploy so phones pick up the new files.
const VERSION = 'qs-v0.2.0';
const FILES = [
  './', 'index.html', 'styles.css', 'app.js', 'seed.js', 'templates.js', 'manifest.webmanifest',
  'vendor/html2canvas.min.js', 'vendor/jspdf.umd.min.js',
  'fonts/cinzel-latin-400-normal.woff2', 'fonts/cinzel-latin-600-normal.woff2',
  'fonts/lora-latin-400-normal.woff2', 'fonts/lora-latin-600-normal.woff2', 'fonts/lora-latin-400-italic.woff2',
  'fonts/playfair-display-latin-400-normal.woff2', 'fonts/playfair-display-latin-600-normal.woff2', 'fonts/playfair-display-latin-400-italic.woff2',
  'fonts/jost-latin-300-normal.woff2', 'fonts/jost-latin-400-normal.woff2', 'fonts/jost-latin-500-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

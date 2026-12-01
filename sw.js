const C = 'rin-v9';
const A = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './js/config.js',
  './js/audio.js',
  './js/colossos.js',
  './js/powers.js',
  './js/input.js',
  './js/logic.js',
  './js/render.js',
  './js/main.js'
];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(A))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));

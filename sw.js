// Changez le numéro de version à chaque mise à jour du jeu
const CACHE = 'lettramots-v2';
const FILES = ['./', './index.html', './style.css', './manifest.json', './js/dictionary.js', './js/board.js', './js/bot.js', './js/app.js', './mots_fr.txt', './mots_ordi.txt', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('lettramots-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});

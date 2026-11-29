// Service worker : l'app s'ouvre instantanément et fonctionne avec un réseau faible.
// Change VERSION à chaque mise en ligne pour forcer la mise à jour des fichiers.
const VERSION = 'solaire-v57';
const ASSETS = [
  './', './index.html', './inscription.html', './profil.html', './app.html', './messages.html', './proches.html', './editer.html', './compte.html', './connexion.html', './conditions.html', './confidentialite.html', './membre.html', './conversation.html', './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/accueil.js', './assets/js/inscription.js', './assets/js/profil.js', './assets/js/app.js', './assets/js/messages.js', './assets/js/proches.js', './assets/js/editer.js', './assets/js/compte.js', './assets/js/fiche.js', './assets/js/wink.js', './assets/js/connexion.js', './assets/js/legal.js', './assets/js/match.js', './assets/js/membre.js', './assets/js/conversation.js',
  './assets/js/common.js', './assets/js/icons.js', './assets/js/data.js',
  './assets/fonts/instrument-sans.woff2', './assets/fonts/instrument-serif.woff2', './assets/fonts/instrument-serif-italic.woff2',
  './assets/icons/icon.svg', './assets/icons/icon-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Jamais de cache pour l'API ni pour les envois.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;

  // Pages : réseau d'abord (contenu à jour), cache si hors ligne.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
    );
    return;
  }
  // Fichiers statiques : cache d'abord.
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});

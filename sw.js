// ============================================================
// CHANGO — Service Worker
// Cache le jeu pour jouer hors-ligne.
// ============================================================

const CACHE_NAME = 'chango-v2.12';
const OFFLINE_URL = './';

// Fichiers essentiels à précharger pour fonctionner hors-ligne.
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './manifest.webmanifest',
  './styles.css',
  './src/main.js',
  './src/config.js',
  './src/storage.js',
  './src/audio.js',
  './src/fx.js',
  './src/mascot.js',
  './src/powers.js',
  './src/engine.js',
  './src/game.js',
  './src/fruits.js',
  './src/levels.js',
  './src/progression.js',
  './assets/fonts/Fredoka-latin.woff2',
  './assets/fonts/Nunito-latin.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/images/map-bg.jpg',
];

// Installation : mise en cache des fichiers statiques.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activation : nettoyage des anciens caches.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Stratégie : cache-first pour les assets, network-first pour la page HTML.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Ignorer les requêtes non-HTTP(S) et les extensions du navigateur.
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Navigations : versuchen le réseau, sinon servir la page hors-ligne.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  // Assets : cache-first.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        // Ne pas mettre en cache les réponses d'erreur ou non-HTTP.
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      }).catch(() => cached);
    })
  );
});

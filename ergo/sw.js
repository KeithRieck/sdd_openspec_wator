/*
 * Service worker for the Wa-Tor app shell.
 *
 * Caches the static app shell and same-origin assets so the app runs offline
 * after the first successful load. The cross-origin Phaser CDN script is
 * cached opportunistically when fetched, so first load requires network.
 *
 * Traces to: app-shell 7, app-shell 8
 */

const CACHE_NAME = 'wator-ergo';
const ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/icon.svg',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './src/main.js',
    './src/config.js',
    './src/scenes/BootScene.js',
    './src/scenes/SimulationScene.js',
    './src/simulation/Random.js',
    './src/simulation/Entity.js',
    './src/simulation/Fish.js',
    './src/simulation/Shark.js',
    './src/simulation/WatorSimulation.js',
    './src/ui/PhaserButton.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;

    if (sameOrigin) {
        event.respondWith(
            caches.match(request).then(
                (cached) =>
                    cached ||
                    fetch(request).then((response) => {
                        if (response && response.ok) {
                            const copy = response.clone();
                            caches
                                .open(CACHE_NAME)
                                .then((cache) => cache.put(request, copy));
                        }
                        return response;
                    })
            )
        );
        return;
    }

    event.respondWith(
        caches.match(request).then(
            (cached) =>
                cached ||
                fetch(request).then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches
                            .open(CACHE_NAME)
                            .then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
        )
    );
});
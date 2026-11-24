/**
 * Service Worker for subpath-safe offline caching of the Wa-Tor app shell.
 * Same-origin shell assets are cached on install; CDN Phaser requests are
 * cached opportunistically when network succeeds.
 *
 * Traces to: PWA-01, PWA-03
 */

const CACHE_NAME = 'wator-gemini_4_hydrogen';
const APP_SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/icon.svg',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './src/main.js',
    './src/config.js',
    './src/simulation/Random.js',
    './src/simulation/Entity.js',
    './src/simulation/Fish.js',
    './src/simulation/Shark.js',
    './src/simulation/WatorSimulation.js',
    './src/scenes/BootScene.js',
    './src/scenes/SimulationScene.js',
    './src/ui/LayoutManager.js',
    './src/ui/PhaserButton.js',
    './src/ui/StatsPanel.js',
    './src/ui/ControlPanel.js',
    './src/ui/PopulationChart.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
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
    if (event.request.method !== 'GET') {
        return;
    }

    const requestUrl = new URL(event.request.url);
    const isSameOrigin = requestUrl.origin === self.location.origin;

    if (isSameOrigin) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) {
                    return cached;
                }
                return fetch(event.request).then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return response;
                });
            })
        );
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (response && (response.ok || response.type === 'opaque')) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});

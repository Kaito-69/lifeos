
const CACHE = "lifeos-v3-001";

const FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./cloud.js",
    "./config.js",
    "./manifest.json",
    "./icon.svg"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("lifeos-") &&
                        key !== CACHE
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") return;
    if (url.origin !== self.location.origin) return;

    if (!url.pathname.startsWith(
        new URL(self.registration.scope).pathname
    )) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);

        try {
            const response = await fetch(request);

            if (response.ok) {
                await cache.put(request, response.clone());
            }

            return response;
        } catch (error) {
            const cached = await cache.match(request);

            if (cached) return cached;

            if (request.mode === "navigate") {
                const fallback = await cache.match("./index.html");
                if (fallback) return fallback;
            }

            return new Response("Offline", {
                status: 503
            });
        }
    })());
});

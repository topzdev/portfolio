// The old site (Nuxt PWA) left a service worker here that keeps showing that site. This one takes its place,
// empties its caches, removes itself and reloads the open tabs. The site registers none. Keep this file for a long while.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) await caches.delete(name);
    await self.registration.unregister();
    for (const tab of await self.clients.matchAll({ type: "window" })) tab.navigate(tab.url);
  })());
});

const CACHE_NAME = "english-study-sheets-v24";
const APP_FILES = [
  "./",
  "./index.html",
  "./EnglishStudySheets.html",
  "./SSCVocabPro.html",
  "./MyProgress.html",
  "./site.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/english-mark.png",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const file of APP_FILES) {
      try {
        await cache.add(file);
      } catch (error) {
        console.warn("Could not precache:", file, error);
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith("english-study-sheets-") && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      let networkResponse;
      try {
        networkResponse = await fetch(request, { cache: "no-store" });
        if (networkResponse.ok) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, networkResponse.clone());
          } catch (error) {
            console.warn("Could not cache navigation:", request.url, error);
          }
          return networkResponse;
        }
      } catch (error) {
        console.warn("Navigation request failed:", request.url, error);
      }

      const cachedRequest = await caches.match(request);
      if (cachedRequest) return cachedRequest;
      const cachedHub = await caches.match("./EnglishStudySheets.html");
      return cachedHub || networkResponse || Response.error();
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      } catch (error) {
        console.warn("Could not cache resource:", request.url, error);
      }
    }
    return response;
  })());
});

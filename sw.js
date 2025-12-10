const CACHE_NAME = "issues-app-v1";

const urlsToCache = [
  "/",
  "/index.html",
  "/src/script.js",
];


self.addEventListener("install", event => {
  console.log("install Event");
  console.log("instalando");
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log("Cacheando archivos base");
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener("activate", event => {
  console.log("Activando y limpiando cachés antiguos...");
  event.waitUntil(
    caches.keys().then(cacheNames => {
      Promise.all(
        cacheNames.map(name => {
          if (name !== CACHE_NAME) {
            console.log("Eliminando caché:", name);
            return caches.delete(name);
          }
        })
      );
    })
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestURL = event.request.url;
  console.log("interceptando:", requestURL);

  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request).then(cachedResponse => {
        return fetch(event.request)
          .then(networkResponse => {
            if (networkResponse && networkResponse.status === 200) {
              if (cachedResponse) {
                return Promise.all([
                  cachedResponse.clone().text(),
                  networkResponse.clone().text()
                ]).then(([cachedText, networkText]) => {
                  if (cachedText !== networkText) {
                    console.log("contenido diferente, actualizando caché:", requestURL);
                    cache.put(event.request, networkResponse.clone());
                  } else {
                    console.log("no se actualiza:", requestURL);
                  }
                  return networkResponse;
                });
              } else {
                console.log("guardando nuevo caché:", requestURL);
                cache.put(event.request, networkResponse.clone());
              }
            }
            return networkResponse;
          })
          .catch(() => {
            console.warn("Error de red, usando caché si existe:", requestURL);
            if (cachedResponse) {
              return cachedResponse;
            }
            return new Response("Sin conexión", {
              status: 503,
              statusText: "Offline",
              headers: { "Content-Type": "text/plain" }
            });
          });
      })
    )
  );
});

// Service worker: кэширует приложение, чтобы оно открывалось без интернета.
const CACHE = "zametki-v2";
const ASSETS = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;

  const url = new URL(e.request.url);

  // Чужие домены (api.github.com и пр.) не кэшируем — пусть идут в сеть напрямую
  if (url.origin !== location.origin) return;

  // Сама страница: сначала сеть (свежая версия), при офлайне — из кэша
  if (e.request.mode === "navigate" ||
      url.pathname.endsWith("index.html") ||
      url.pathname.endsWith("/zametki/") ||
      url.pathname.endsWith("/zametki")) {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return res;
        })
        .catch(() =>
          caches.match(e.request).then(r => r || caches.match("index.html"))
        )
    );
    return;
  }

  // Остальные ресурсы: сначала кэш, при отсутствии — сеть
  e.respondWith(
    caches.match(e.request).then(r =>
      r || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
    )
  );
});

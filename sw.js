// Collective Coordination — service worker (network-first, cache μόνο offline fallback)
const CACHE = "cc-v15";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=15",
  "./app.js?v=15",
  "./qr.js?v=15",
  "./ledger.js?v=15",
  "./manifest.webmanifest",
  "./site-qr.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cc-v") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Η παγκόσμια πλατφόρμα είναι ξεχωριστή εφαρμογή (/global/): ποτέ δεν την αγγίζει αυτό το SW.
  if (url.pathname.includes("/global/")) return;
  // Network-first για όλα: ποτέ παλιό app.js με νέο index.html.
  // Το cache χρησιμοποιείται μόνο όταν δεν υπάρχει δίκτυο (offline).
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.open(CACHE).then((c) =>
          c.match(e.request, { ignoreSearch: true }).then(
            (hit) => hit || c.match("./index.html", { ignoreSearch: true })
          )
        )
      )
  );
});

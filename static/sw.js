// Keeps a copy of the app on the device so it opens and plays without internet.
// Each version gets its own cache; installing a new version fetches all its files before it takes over.
const V = "1.4.3-rc.11";
const CACHE = "sol-doku-" + V;
const FILES = [
  "./",
  `style.css?v=${V}`,
  `sudoku.js?v=${V}`,
  `sol.js?v=${V}`,
  `solat.js?v=${V}`,
  `sfx.js?v=${V}`,
  `app.js?v=${V}`,
  "print.html",
  `print.js?v=${V}`,
  `pdffonts.js?v=${V}`,
  "noise.png",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "fonts/ChakraPetch-400.woff2",
  "fonts/ChakraPetch-500.woff2",
  "fonts/ChakraPetch-600.woff2",
  "fonts/ChakraPetch-700.woff2",
  "fonts/ShareTechMono-400.woff2",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sol-doku-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.endsWith("/version.json")) return;
  const scope = new URL(self.registration.scope).pathname;
  const page = req.mode === "navigate" && (url.pathname === scope || url.pathname === scope + "index.html");
  e.respondWith(
    caches.open(CACHE)
      .then((c) => c.match(page ? "./" : req))
      .then((hit) => hit || fetch(req))
  );
});

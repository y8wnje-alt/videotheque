// Fonctionnement hors connexion. publier.bat augmente VERSION à chaque mise à jour.
// Ne supprime que ses propres caches : d'autres applications partagent la même adresse github.io.
const VERSION = "videotheque-v5", AFFICHES = "videotheque-affiches", MAX = 1500;
const FICHIERS = ["./", "index.html", "affichages.css", "style.css", "affichage.js", "logique.js", "services.js", "app.js", "tv.html", "tv.js", "manifest.webmanifest",
  "icon-192.png", "icon-512.png", "decor-pc-clair.svg", "decor-pc-sombre.svg",
  "polices/barlow-latin-400-normal.woff2", "polices/barlow-latin-600-normal.woff2", "polices/barlow-condensed-latin-600-normal.woff2", "polices/barlow-condensed-latin-700-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^videotheque-v\d+$/.test(n) && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url);
  if (u.hostname === "image.tmdb.org") return e.respondWith(affiche(e.request));
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
async function affiche(req) {
  const c = await caches.open(AFFICHES), r = await c.match(req.url);
  if (r) return r;
  const rep = await fetch(req);
  if (rep.ok || rep.type === "opaque") {
    try { await c.put(req.url, rep.clone()); const k = await c.keys(); if (k.length > MAX) await Promise.all(k.slice(0, 100).map(x => c.delete(x))); } catch (err) { /* espace plein : l'affiche reste visible en ligne */ }
  }
  return rep;
}

// Puppy Pals service worker: precache the app so it opens offline.
// Network-first, so a fresh online visit always gets the latest pups; the cache is the offline fallback.
var CACHE = "puppy-pals-v65";
var FILES = ["./", "index.html", "style.css", "dogs.js", "breeds.js", "app.js", "quiz.js", "pairs.js", "sounds.js", "sticker.js", "match.js", "compare.js", "theme.js", "catch.js", "bark.js", "trophies.js", "world.js", "scramble.js", "streak.js", "peekaboo.js", "home.js", "oddpup.js", "maker.js", "puzzle.js", "story.js", "hide.js", "post.js", "walk.js", "night.js", "advent.js", "vet.js", "count.js", "sums.js", "where.js", "opposite.js", "colors.js", "bath.js", "shadow.js", "bake.js", "maze.js", "day.js", "farm.js", "pattern.js", "lineup.js", "feelings.js", "spot.js", "jump.js", "manifest.webmanifest",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("puppy-pals-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && res.type === "basic") { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    // URL state lives in ?q=&size=..., so ignore the query when looking up the offline copy
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
    });
  }));
});

/* 28 Weeks Of Legislation: keeps the whole app on the phone so it opens with no signal.
   Change VERSION on every release. Phones then download the new files and offer an Update button.
   about.md is the exception: the app checks for a new copy whenever there is signal, so edits to it need no release. */
"use strict";
var VERSION = "28w-2027-01-02b";
var FILES = ["./", "index.html", "css/app.css", "js/search.js", "js/fv.js", "js/ride.js", "js/flow.js", "js/drink.js", "js/young.js", "js/divert.js", "js/warrant.js", "js/app.js", "data/guide.json", "about.md", "manifest.webmanifest", "fonts/atkinson-hyperlegible-next.woff2", "fonts/montserrat-800-title.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (u) { return new Request(u, { cache: "reload" }); })); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf("28w-") === 0 && n !== VERSION; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("message", function (e) { if (e.data === "go") self.skipWaiting(); });
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (/\/about\.md$/.test(u.pathname)) { fresh(e, r.url); return; }
  e.respondWith(caches.open(VERSION).then(function (c) { return r.mode === "navigate" ? c.match("index.html") : c.match(r, { ignoreSearch: true }); }).then(function (hit) { return hit || fetch(r); }));
});
/* newest copy when there is signal, the stored copy when there is none or it takes more than 2.5 seconds */
function fresh(e, url) {
  var store = caches.open(VERSION), net = fetch(new Request(url, { cache: "no-cache" })).then(function (res) {
    if (!res.ok) throw new Error("about.md " + res.status); var copy = res.clone(); return store.then(function (c) { return c.put("about.md", copy); }).then(function () { return res; });
  });
  e.waitUntil(net.catch(function () {}));
  e.respondWith(store.then(function (c) { return c.match("about.md"); }).then(function (old) {
    if (!old) return net;
    return new Promise(function (ok) { var t = setTimeout(function () { ok(old); }, 2500); net.then(function (res) { clearTimeout(t); ok(res); }, function () { clearTimeout(t); ok(old); }); });
  }));
}

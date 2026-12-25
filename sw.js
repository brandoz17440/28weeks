/* 28 Weeks Of Legislation: keeps the whole app on the phone so it opens with no signal.
   Change VERSION on every release. Phones then download the new files and offer an Update button. */
"use strict";
var VERSION = "28w-2026-12-25d";
var FILES = ["./", "index.html", "css/app.css", "js/search.js", "js/fv.js", "js/app.js", "data/guide.json", "manifest.webmanifest", "fonts/atkinson-hyperlegible-next.woff2", "fonts/montserrat-800-title.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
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
  e.respondWith(caches.open(VERSION).then(function (c) { return r.mode === "navigate" ? c.match("index.html") : c.match(r, { ignoreSearch: true }); }).then(function (hit) { return hit || fetch(r); }));
});

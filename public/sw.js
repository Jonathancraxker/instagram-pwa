importScripts("/src/js/idb.js");
importScripts("/src/js/utility.js");

var CACHE_STATIC_NAME = "static-v5";
var CACHE_DYNAMIC_NAME = "dynamic-v5";

var STATIC_FILES = [
  "/",
  "/index.html",
  "/offline.html",
  "/src/js/app.js",
  "/src/js/feed.js",
  "/src/js/material.min.js",
  "/src/css/app.css",
  "/src/css/feed.css",
  "https://fonts.googleapis.com/css?family=Roboto:400,700",
  "https://fonts.googleapis.com/icon?family=Material+Icons",
  "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css"
];

self.addEventListener("install", function (event) {
  console.log("[Service Worker] Installing Service Worker ...", event);
  event.waitUntil(
    caches.open(CACHE_STATIC_NAME).then(function (cache) {
      console.log("[Service Worker] Precaching App Shell");
      return cache.addAll(STATIC_FILES);
    })
  );
});

self.addEventListener("activate", function (event) {
  console.log("[Service Worker] Activating Service Worker ....", event);
  event.waitUntil(
    caches.keys().then(function (keyList) {
      return Promise.all(
        keyList.map(function (key) {
          if (key !== CACHE_STATIC_NAME && key !== CACHE_DYNAMIC_NAME) {
            console.log("[Service Worker] Removing old cache.", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

function isInArray(string, array) {
  var cachePath;
  if (string.indexOf(self.origin) === 0) {
    cachePath = string.substring(self.origin.length);
  } else {
    cachePath = string;
  }
  return array.indexOf(cachePath) > -1;
}

self.addEventListener("fetch", function (event) {
  var url = "https://cuysvewbqjurhoisrucw.supabase.co/rest/v1/posts";

  if (event.request.url.indexOf(url) > -1) {
    event.respondWith(
      fetch(event.request)
        .then(function (res) {
          var clonedRes = res.clone();
          caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
            cache.put(event.request, clonedRes);
          });
          return res;
        })
        .catch(function () {
          return caches.match(event.request);
        })
    );
  } else {
    event.respondWith(
      caches.match(event.request).then(function (response) {
        if (response) {
          return response;
        } else {
          return fetch(event.request)
            .then(function (res) {
              return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
                cache.put(event.request.url, res.clone());
                return res;
              });
            })
            .catch(function () {
              if (event.request.headers.get("accept") && event.request.headers.get("accept").includes("text/html")) {
                return caches.open(CACHE_STATIC_NAME).then(function (cache) {
                  return cache.match("/offline.html");
                });
              }
            });
        }
      })
    );
  }
});

self.addEventListener("sync", function (event) {
  console.log("[Service Worker] Background syncing", event);
  if (event.tag === "sync-new-posts") {
    console.log("[Service Worker] Syncing new Posts");
    event.waitUntil(
      readAllData("sync-posts").then(function (data) {
        for (var dt of data) {
          fetch("https://cuysvewbqjurhoisrucw.supabase.co/rest/v1/posts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json",
              "apikey": "sb_publishable_ucNhoq9A6Mqt5PDPdiry7g_-XDF4ts-",
              "Authorization": "Bearer sb_publishable_ucNhoq9A6Mqt5PDPdiry7g_-XDF4ts-"
            },
            body: JSON.stringify({
              title: dt.title,
              location: dt.location,
              image: "https://cuysvewbqjurhoisrucw.supabase.co/storage/v1/object/public/post-images/icono_tel.png"
            })
          })
            .then(function (res) {
              console.log("[Service Worker] Post guardado en Supabase", res);
              if (res.ok) {
                deleteItemFromIDB("sync-posts", dt.id);
              }
            })
            .catch(function (err) {
              console.log("[Service Worker] Error al sincronizar:", err);
            });
        }
      })
    );
  }
});
            


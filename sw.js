// Guarda la app en el teléfono para que abra aunque no haya internet.
// Si cambias algún archivo de la app, sube este número (v23, v24…) para que todos reciban la versión nueva.
const VERSION = "presupuesto-v40";
const SHELL = ["./","index.html","estilo.css","paletas.js","app.js","iconos.js","ilustraciones.js","engine.js","ahorros.js","prestamos.js","clave.js","frase.js","instalar.js","importar.js","plan.js","controles.js","deteccion.js","anio.js","factura.js","lector.js","monedas.js","avisos.js","pita.js","libra.js","pdfcredito.js","firebase-config.js","manifest.webmanifest",
  "fonts/cardo-regular.woff2","fonts/cardo-italic.woff2","fonts/cardo-bold.woff2","fonts/source-sans-3.woff2",
  "icons/logo.svg","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-192.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png","icons/favicon-96.png","favicon.ico"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Nunca interceptar el inicio de sesión ni la base de datos
  if (url.hostname.includes("googleapis.com")) return;
  if (url.hostname.endsWith("firebaseapp.com") || url.pathname.startsWith("/__/")) return;
  const isApp = url.origin === location.origin;
  const isLib = url.hostname === "www.gstatic.com";
  if (!isApp && !isLib) return;
  if (isApp) {
    // Primero internet (para recibir cambios), y si no hay, la copia guardada
    e.respondWith(fetch(req, { cache: "no-cache" }).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
  } else {
    // Librerías de Firebase: la copia guardada primero
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return res; })));
  }
});

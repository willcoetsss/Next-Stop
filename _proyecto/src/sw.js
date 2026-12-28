// Service worker de Next Stop: la app funciona sin conexión y se actualiza sola.
// Página: red primero (revalidando con el servidor) y, sin conexión, la copia guardada. Audio: copia guardada primero.
const CACHE = "ns-v__V__", AUDIO = "ns-audio-1";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./dunno.svg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ns-") && k !== CACHE && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Safari pide el audio por trozos (Range): hay que contestarle con 206 y el trozo exacto
async function audio(req) {
  const c = await caches.open(AUDIO), key = req.url.split("?")[0]; let r = await c.match(key);
  if (!r) { r = await fetch(key); if (!r.ok) return r; await c.put(key, r.clone()); }
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || ""); if (!range) return r;
  const buf = await r.arrayBuffer(), n = buf.byteLength;
  const a = range[1] ? +range[1] : Math.max(0, n - +range[2]), b = range[1] && range[2] ? Math.min(+range[2], n - 1) : n - 1;
  if (a >= n) return new Response(null, {status: 416, headers: {"Content-Range": `bytes */${n}`}});
  return new Response(buf.slice(a, b + 1), {status: 206, headers: {"Content-Type": "audio/mpeg", "Content-Range": `bytes ${a}-${b}/${n}`, "Content-Length": String(b - a + 1), "Accept-Ranges": "bytes"}});
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req).then(r => { c.put(req, r.clone()); return r; }))); return; }
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (url.pathname.endsWith(".mp3")) { e.respondWith(audio(req)); return; }
  const fresh = req.mode === "navigate" ? fetch(url.href, {cache: "no-cache", credentials: "same-origin"}) : fetch(req, {cache: "no-cache"});
  e.respondWith(fresh.then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req.mode === "navigate" ? "./index.html" : req, copy)); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(req).then(r => r || (req.mode === "navigate" ? c.match("./index.html") : Response.error())))));
});

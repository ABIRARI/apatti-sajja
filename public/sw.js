const VERSION = new URL(self.location).searchParams.get("v") || "1";
const SHELL = `shell-${VERSION}`;
const OFFLINE = "offline-videos"; // Filled only when a visitor chooses to save a video.
const PAGES = ["/", "/category", "/watch"];
const ART = [
  "fire", "flood", "earthquake", "lightning", "cyclone", "heatwave", "landslide", "drought", "gas-leak",
  "electrical", "road-accident", "first-aid", "stampede", "industrial", "drowning", "forest-fire", "biological", "preparedness",
].map((n) => `/illustrations/${n}.svg`);

async function precache() {
  const cache = await caches.open(SHELL);
  const assets = new Set([...ART, "/icons/icon-192.png"]);
  for (const page of PAGES) {
    const res = await fetch(page, { cache: "reload" });
    if (!res.ok) throw new Error(`precache ${page}`);
    await cache.put(page, res.clone());
    for (const m of (await res.text()).matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g)) assets.add(m[0]);
  }
  // Fonts are referenced from inside the stylesheets.
  for (const css of [...assets].filter((a) => a.endsWith(".css"))) {
    const text = await (await fetch(css)).text();
    for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const url = new URL(m[1], new URL(css, self.location.origin));
      if (/devanagari|latin-[4-8]00/.test(url.pathname) && url.pathname.endsWith(".woff2")) assets.add(url.pathname);
    }
  }
  await Promise.all([...assets].map((a) => cache.add(a).catch(() => {})));
}

self.addEventListener("install", (event) => event.waitUntil(precache().then(() => self.skipWaiting())));

self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("shell-") && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

/** Video players ask for byte ranges, which have to be cut from the saved copy. */
async function fromSaved(request, saved) {
  const range = request.headers.get("range")?.match(/bytes=(\d+)-(\d*)/);
  if (!range) return saved;
  const blob = await saved.blob();
  const start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]), blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "content-type": saved.headers.get("content-type") || "video/mp4",
      "content-range": `bytes ${start}-${end}/${blob.size}`,
      "content-length": String(end - start + 1),
      "accept-ranges": "bytes",
    },
  });
}

async function handle(request) {
  const url = new URL(request.url);
  const saved = await (await caches.open(OFFLINE)).match(request.url);
  if (saved) return fromSaved(request, saved);

  const cache = await caches.open(SHELL);
  if (request.mode === "navigate") {
    try {
      return await fetch(request);
    } catch {
      return (await cache.match(url.pathname)) || (await cache.match("/"));
    }
  }

  const isAsset =
    (url.origin === self.location.origin && /^\/(_next\/static|illustrations|icons)\//.test(url.pathname)) || request.destination === "image";
  if (!isAsset) return fetch(request);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  if (event.request.method === "GET" && event.request.url.startsWith("http")) event.respondWith(handle(event.request));
});

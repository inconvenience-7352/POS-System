// Build substitutes only the revision, mode and local asset list.
const root = self.registration.scope
const prefix = `school-pos:${root}:`
const core = `${prefix}c67736e56c7f5183`
const files = ["app.webmanifest","assets/decode-CQkLKUEX.js","assets/fixture-DO4t8EBc.js","assets/index-BFCn4fHo.css","assets/index-Cor2HPfO.js","assets/workbook-DkvJveU0.js","assets/zxing_reader-xXr49bmf.wasm","icon-192.png","icon-512.png","index.html"]
const optional = Boolean(0)
const extra = ["merge/index.html", "merge/app.js", "merge/style.css"]
const addons = `${core}:addon`
const url = (p) => new URL(p, root).href
async function fill(key, list) {
  const cache = await caches.open(key)
  await cache.addAll(list.map((p) => new Request(url(p), { cache: "reload" })))
}
async function complete(key, list) {
  const cache = await caches.open(key)
  const saved = new Set((await cache.keys()).map((r) => r.url))
  return list.every((p) => saved.has(url(p)))
}
self.addEventListener("install", (e) => e.waitUntil(fill(core, files)))
// Waiting workers activate after the last window closes. Never force an in-flight checkout to reload.
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== core && key !== addons) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener("message", (e) =>
  e.waitUntil(
    (async () => {
      const port = e.ports[0]
      try {
        if (e.data === "status" && !(await complete(core, files))) await fill(core, files)
        if (optional && e.data === "prepare") await fill(addons, extra)
        port.postMessage({
          ready: await complete(core, files),
          optional,
          prepared: optional && (await complete(addons, extra)),
        })
      } catch {
        port.postMessage({ ready: false, optional, prepared: false })
      }
    })(),
  ),
)
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== "GET" || !u.href.startsWith(root)) return
  const p = u.pathname.slice(new URL(root).pathname.length) || "index.html"
  const key = files.includes(p) ? core : optional && extra.includes(p) ? addons : null
  if (!key) return
  e.respondWith(caches.open(key).then(async (cache) => (await cache.match(url(p))) || fetch(e.request)))
})

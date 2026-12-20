// Build substitutes only the revision, mode and local asset list.
const root = self.registration.scope
const prefix = `school-pos:${root}:`
const core = `${prefix}de04b994d72ad9a4`
const files = ["app.webmanifest","assets/decode-CQkLKUEX.js","assets/fixture-JcWBb8A4.js","assets/index-31606mLO.js","assets/index-Con6S0Cf.css","assets/workbook-bm-03Dhp.js","assets/zxing_reader-xXr49bmf.wasm","icon-192.png","icon-512.png","index.html"]
const optional = Boolean(1)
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
  const path = u.pathname.slice(new URL(root).pathname.length)
  const p = path === "merge/" ? "merge/index.html" : path || "index.html"
  const key = files.includes(p) ? core : optional && extra.includes(p) ? addons : null
  if (!key) return
  e.respondWith(
    caches.open(key).then(async (cache) => {
      const saved = await cache.match(url(p))
      if (saved) return saved
      try {
        return await fetch(e.request)
      } catch (error) {
        if (p !== "merge/index.html") throw error
        return new Response(
          "統合機能は未準備です。レジに戻り、通信できるときに「履歴」→「管理」→「統合機能を準備」を押すか、Excelで手動統合してください。",
          {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          },
        )
      }
    }),
  )
})

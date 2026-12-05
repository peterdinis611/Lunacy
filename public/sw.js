/* Lunacy service worker — precache shell, network-first for navigations/API. */
const CACHE = "lunacy-shell-v1"
const PRECACHE = ["/", "/workspace", "/manifest.webmanifest"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Never cache Convex / auth / API mutations path
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("convex") ||
    request.headers.get("accept")?.includes("text/event-stream")
  ) {
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && request.mode === "navigate") {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        if (request.mode === "navigate") {
          const fallback = await caches.match("/workspace")
          if (fallback) return fallback
        }
        return Response.error()
      }),
  )
})

/* Lunacy service worker — cache only the public shell. */
const CACHE = "lunacy-shell-v2"
const PRECACHE = ["/", "/manifest.webmanifest"]

function isPublicShell(url) {
  return (
    url.pathname === "/" ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/icon.svg" ||
    url.pathname.startsWith("/icons/")
  )
}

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

  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/workspace") ||
    url.pathname.startsWith("/file/") ||
    url.pathname.startsWith("/s/") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/register") ||
    url.pathname.includes("convex") ||
    request.headers.get("accept")?.includes("text/event-stream")
  ) {
    return
  }

  if (!isPublicShell(url) && request.mode === "navigate") {
    return
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && isPublicShell(url)) {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put(request, copy))
        }
        return response
      })
      .catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        if (request.mode === "navigate") {
          const fallback = await caches.match("/")
          if (fallback) return fallback
        }
        return Response.error()
      }),
  )
})

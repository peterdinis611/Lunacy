import { NextResponse } from "next/server"
import {
  convexAuthNextjsProxy,
  nextjsProxyRedirect,
} from "@/lib/convexAuth"

const PUBLIC_PATHS = new Set([
  "/",
  "/login",
  "/register",
  "/robots.txt",
  "/sitemap.xml",
  "/social-card",
  "/icon.svg",
  "/sw.js",
  "/manifest.webmanifest",
])

function isPublicAsset(path: string) {
  return (
    path.startsWith("/icons/") ||
    path.startsWith("/media/") ||
    path === "/next.svg" ||
    path === "/globe.svg" ||
    path === "/file.svg"
  )
}

function isPublicApi(path: string, method: string) {
  if (!path.startsWith("/api/")) return false
  if (path.startsWith("/api/collab/") && method !== "GET" && method !== "HEAD") {
    return false
  }
  return true
}

export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const path = request.nextUrl.pathname
  const isPublic =
    PUBLIC_PATHS.has(path) ||
    isPublicAsset(path) ||
    isPublicApi(path, request.method) ||
    path.startsWith("/_next") ||
    path.startsWith("/preview/") ||
    path.startsWith("/s/")

  // Avoid hitting Convex for auth checks on purely public assets/pages unless
  // we need the result (login/register redirect when already signed in).
  const needsAuthCheck =
    path === "/login" || path === "/register" || !isPublic

  if (!needsAuthCheck) return

  let authed = false
  try {
    authed = await isAuthenticated()
  } catch {
    // Convex down / network blip — treat as signed out instead of crashing.
    authed = false
  }

  if ((path === "/login" || path === "/register") && authed) {
    return nextjsProxyRedirect(request, "/workspace")
  }

  if (!isPublic && !authed) {
    if (path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Sign in required", code: "unauthenticated" },
        { status: 401 },
      )
    }
    return nextjsProxyRedirect(request, "/login")
  }
})

export const config = {
  matcher: ["/((?!auth(?:/|$)|_next/static|_next/image|favicon.ico).*)"],
}

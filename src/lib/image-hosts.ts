/** Hosts the editor actually loads into `<img>` / SVG `<image>`. */
export const IMAGE_HOSTS = [
  "picsum.photos",
  "fastly.picsum.photos",
  "i.picsum.photos",
  "api.dicebear.com",
  "api.iconify.design",
  "www.artic.edu",
  "artic.edu",
  "lakeimagesweb.artic.edu",
  "images.metmuseum.org",
  "openaccess-cdn.clevelandart.org",
] as const

export function isAllowedImageHost(hostname: string) {
  const host = hostname.toLowerCase()
  if ((IMAGE_HOSTS as readonly string[]).includes(host)) return true
  if (host.endsWith(".artic.edu")) return true
  if (host.endsWith(".convex.cloud") || host.endsWith(".convex.site")) return true
  return false
}

export function imageSrcCsp() {
  return [
    "'self'",
    "data:",
    "blob:",
    ...IMAGE_HOSTS.map((host) => `https://${host}`),
    "https://*.artic.edu",
    "https://*.convex.cloud",
    "https://*.convex.site",
    "http://127.0.0.1:3210",
    "http://localhost:3210",
  ].join(" ")
}

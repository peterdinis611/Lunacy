import type { NextConfig } from "next";
import { baseSecurityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    goRoutes: true,
    // ConvexAuthNextjsServerProvider dynamically imports a client module after
    // cookies()/connection(); Prefetch instant-validation can't resolve that
    // module factory and floods the overlay. Opt in per-route later with
    // `export const instant = true` once those segments are shell-safe.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: baseSecurityHeaders(),
      },
      {
        source: "/s/:path*",
        headers: baseSecurityHeaders({ share: true }),
      },
      {
        source: "/s/:token/embed",
        headers: baseSecurityHeaders({ share: true, embed: true }),
      },
    ];
  },
};

export default nextConfig;

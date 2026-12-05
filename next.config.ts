import type { NextConfig } from "next";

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
};

export default nextConfig;

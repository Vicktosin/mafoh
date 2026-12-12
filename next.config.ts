import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Development only: let phones on the same Wi-Fi (192.168.x.x) or Tailscale (100.x.x.x) load the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "100.*.*.*"],
  // PGlite loads its WebAssembly file from its own folder; bundling breaks that path. Postgres driver likewise.
  // Business uploads go one file per request, up to 10 MB each (spec 9).
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "exceljs"],
  // The database client reads its migration files from disk at startup; ship them with every server function
  // (hosting like Vercel only copies files the code imports).
  outputFileTracingIncludes: { "/*": ["./packages/db/migrations/**/*"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

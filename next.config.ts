import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Lets phones on a private Wi-Fi network use the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  // Room for a 3 MB event cover.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Server Action arguments include passwords and ID numbers; never log them.
  logging: { serverFunctions: false },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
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

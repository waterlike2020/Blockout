import type { NextConfig } from "next";

/**
 * Dev-only HMR/asset origins (hostname only; no scheme/port).
 * localhost is already allowed by Next.js — list LAN/loopback IPs used locally.
 */
const allowedDevOrigins = [
  "127.0.0.1",
  "172.30.1.82",
] as const;

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [...allowedDevOrigins],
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
};

export default nextConfig;

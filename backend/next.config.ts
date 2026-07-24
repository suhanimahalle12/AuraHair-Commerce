/**
 * next.config.backend.ts
 *
 * Used by `npm run dev:backend` (port 8000).
 * This config runs ONLY the API routes — no page rendering.
 * The frontend Next.js instance (port 3000) proxies all /api/* traffic here.
 *
 * How it works:
 *  - We keep the same codebase (models, services, auth) — zero duplication.
 *  - next-auth runs here, so /api/auth/* sessions are created on this process.
 *  - The frontend proxies cookies transparently so auth "just works".
 */

import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// Both apps share ONE set of env files at the repo root. Next only auto-loads
// env from its own project dir (backend/), so we explicitly load the root
// env here — single source of truth, no duplicated secrets across dirs.
loadEnvConfig(path.resolve(process.cwd(), ".."));

const backendConfig: NextConfig = {
  // No standalone output needed for dev
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),

  // Redirect all page requests back to the frontend on port 3000.
  // This ensures that if someone accidentally hits the backend port,
  // they get redirected to the proper frontend.
  async redirects() {
    return [
      {
        source: "/",
        destination: "http://localhost:3000",
        permanent: false,
      },
      {
        // uploads/ is excluded: the frontend proxies /uploads/* HERE to serve
        // admin-uploaded images from this app's public dir (lib/storage.ts).
        source: "/((?!api|_next|uploads).*)",
        destination: "http://localhost:3000/:path*",
        permanent: false,
      },
    ];
  },

  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default backendConfig;

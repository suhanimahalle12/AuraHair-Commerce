/**
 * next.config.frontend.ts
 *
 * Used by `npm run dev:frontend` (port 3000).
 * This config runs ONLY the frontend pages — no API route handlers.
 * All /api/* requests are proxied to the backend Next.js instance on port 8000.
 *
 * How it works:
 *  - rewrites() transparently forwards /api/* → http://localhost:8000/api/*
 *  - Cookies (including next-auth session cookies) are forwarded automatically
 *    by Next.js rewrites, so authentication works seamlessly.
 *  - next-auth's /api/auth/* routes (signin, signout, callback) are also
 *    proxied to the backend, which is the single auth authority.
 */

import path from "node:path";
import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";

// Both apps share ONE set of env files at the repo root. Next only auto-loads
// env from its own project dir (frontend/), so we explicitly load the root
// env here — single source of truth, no duplicated secrets across dirs.
loadEnvConfig(path.resolve(process.cwd(), ".."));

const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN || "http://localhost:8000";

const frontendConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),

  // Frontend server components import shared code (models, lib, db) from
  // ../backend, which lives outside this app's directory. Next blocks
  // out-of-root imports unless externalDir is enabled.
  experimental: {
    externalDir: true,
  },

  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  /**
   * Proxy all API calls from the frontend (port 3000) → backend (port 8000).
   * This is transparent to the browser — the browser still sends requests to
   * port 3000, Next.js silently forwards them server-side to port 8000.
   */
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_ORIGIN}/api/:path*`,
      },
      {
        // Admin image uploads are written by the backend process to ITS
        // public/uploads dir (local-disk dev fallback in lib/storage.ts).
        // The browser requests them from this app's origin, so proxy them
        // through — without this, every uploaded image 404s on the client.
        source: "/uploads/:path*",
        destination: `${BACKEND_ORIGIN}/uploads/:path*`,
      },
    ];
  },
};

export default frontendConfig;

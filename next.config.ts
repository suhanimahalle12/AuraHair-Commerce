import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lean, self-contained server bundle for the production Docker image
  // (Dockerfile copies .next/standalone instead of node_modules + source).
  output: "standalone",
  images: {
    formats: ["image/avif", "image/webp"],
    // Product placeholder art is first-party SVG (public/images/products);
    // scripts are neutralised via the CSP below.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  eslint: {
    // Linting is a separate, mandatory gate (npm run lint — pre-commit + CI).
    // Running it inside `next build` doubles memory use for no extra coverage.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;

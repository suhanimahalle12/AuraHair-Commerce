import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  eslint: {
    // Linting is a separate, mandatory gate (npm run lint — pre-commit + CI).
    // Running it inside `next build` doubles memory use for no extra coverage.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;

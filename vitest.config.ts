import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    hookTimeout: 120_000,
    testTimeout: 60_000,
    // Each suite boots its own mongodb-memory-server; capping parallelism
    // prevents spawn-storms on loaded machines (observed rare flakes).
    maxWorkers: 4,
    minWorkers: 1,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@backend": path.resolve(__dirname, "./backend"),
    },
  },
});

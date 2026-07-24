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
    // Mirror the root tsconfig paths (post-split layout): @/lib and @/models
    // live under backend/, @backend/* addresses the backend app root.
    alias: [
      { find: /^@\/lib\//, replacement: path.resolve(__dirname, "./backend/lib") + "/" },
      { find: /^@\/models\//, replacement: path.resolve(__dirname, "./backend/models") + "/" },
      { find: /^@\//, replacement: path.resolve(__dirname, "./backend/src") + "/" },
      { find: /^@backend\//, replacement: path.resolve(__dirname, "./backend") + "/" },
    ],
  },
});

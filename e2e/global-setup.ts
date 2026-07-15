import { execSync } from "node:child_process";

/** Deterministic starting state: drop + reseed before the E2E suite. */
export default function globalSetup(): void {
  execSync("npm run seed:reset", { stdio: "inherit" });
}

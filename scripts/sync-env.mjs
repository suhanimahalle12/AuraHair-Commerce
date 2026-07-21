/* eslint-disable no-console -- standalone CLI script, console is its UI */
/**
 * sync-env.mjs
 *
 * The repo-root `.env.local` is the SINGLE source of truth for secrets.
 * Because the frontend and backend run as separate Next.js apps from their
 * own directories, each needs its own `.env.local` next to it (Next only
 * loads env from the app's own folder, and this machine blocks symlinks).
 *
 * This script copies the root `.env.local` into frontend/ and backend/ so
 * the copies can never drift — you only ever edit the root file.
 * It runs automatically before `npm run dev` in each app (their `predev`).
 *
 * Safe to run anytime; no-op if the root file is missing.
 */
import { existsSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, ".env.local");

if (!existsSync(source)) {
  console.warn("[sync-env] root .env.local not found — skipping (copy .env.example → .env.local first)");
  process.exit(0);
}

for (const app of ["frontend", "backend"]) {
  const dest = path.join(root, app, ".env.local");
  copyFileSync(source, dest);
  console.log(`[sync-env] .env.local → ${app}/.env.local`);
}

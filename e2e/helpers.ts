import type { Page } from "@playwright/test";

export const ADMIN_EMAIL = "admin@ojas.in";
export const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "OjasOwner!2026";

/** Signs in through the real login form and waits for the account redirect. */
export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/account/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/account");
}

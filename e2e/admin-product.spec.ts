import { test, expect } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, login } from "./helpers";

/**
 * Critical flow 2 (CLAUDE.md §6): admin login → create product →
 * the product appears on the live storefront without a deploy.
 */
test("admin creates a product and it appears live", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);

  await page.goto("/admin/products");
  await page.getByRole("button", { name: "New product" }).click();

  await page.getByLabel("Name").fill("E2E Test Elixir");
  await page.getByLabel("Status").selectOption("active");
  await page.getByLabel("Short description (cards + PDP intro)").fill("An elixir created by the E2E suite.");

  // The default variant row.
  await page.getByLabel("SKU").fill("OJ-E2E-100");
  await page.getByLabel("Label", { exact: true }).fill("100 ml");
  await page.getByLabel("Price (₹)").fill("2500");
  await page.getByLabel("Stock").fill("25");

  await page.getByRole("button", { name: "Save & publish live" }).click();
  await expect(page.getByText("Product created.")).toBeVisible();

  // Live on the storefront (slug auto-generated from the name).
  await page.goto("/products/e2e-test-elixir");
  await expect(page.getByRole("heading", { level: 1, name: "E2E Test Elixir" })).toBeVisible();
  await expect(page.getByText("₹2,500").first()).toBeVisible();
  await expect(page.getByText("An elixir created by the E2E suite.")).toBeVisible();

  // And discoverable in the shop grid.
  await page.goto("/shop?sort=newest");
  await expect(page.getByRole("heading", { name: "E2E Test Elixir" })).toBeVisible();
});

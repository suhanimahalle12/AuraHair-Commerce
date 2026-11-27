import { test, expect } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, login } from "./helpers";

/**
 * Critical flow 2 (CLAUDE.md §6): admin login → create product →
 * the product appears on the live storefront without a deploy.
 */
test("admin creates a product and it appears live", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);

  // Products are created on the dedicated create page (slug auto-fills from the name).
  await page.goto("/admin/products/create");

  await page.getByLabel("Product Name *").fill("E2E Test Elixir");
  await page.getByLabel("Product Status").selectOption("active");
  await page.getByLabel("Short Description (Subtitle / Cards)").fill("An elixir created by the E2E suite.");

  // The form starts with two prefilled variant rows: give both unique SKUs and
  // set the first (default) row's label, price and stock.
  const skus = page.getByLabel("Variant SKU");
  await skus.nth(0).fill("OJ-E2E-100");
  await skus.nth(1).fill("OJ-E2E-200");
  await page.getByLabel("Variant Label").first().fill("100 ml");
  await page.getByLabel("Price (₹)", { exact: true }).first().fill("2500");
  await page.getByLabel("Stock", { exact: true }).first().fill("25");

  await page.getByRole("button", { name: "Save & Publish Product" }).click();
  await expect(page.getByText('Product "E2E Test Elixir" successfully published live!')).toBeVisible();

  // Live on the storefront (slug auto-generated from the name).
  await page.goto("/products/e2e-test-elixir");
  await expect(page.getByRole("heading", { level: 1, name: "E2E Test Elixir" })).toBeVisible();
  await expect(page.getByText("₹2,500").first()).toBeVisible();
  await expect(page.getByText("An elixir created by the E2E suite.").first()).toBeVisible();

  // And discoverable in the shop grid.
  await page.goto("/shop?sort=newest");
  await expect(page.getByRole("heading", { name: "E2E Test Elixir" })).toBeVisible();
});

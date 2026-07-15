import { test, expect } from "@playwright/test";

/**
 * Critical flow 1 (CLAUDE.md §6): browse → filter → PDP → add to cart →
 * checkout (guest, COD) → order confirmation.
 */
test("guest completes a COD purchase end to end", async ({ page }) => {
  // Browse the shop with a live filter.
  await page.goto("/shop?format=oil");
  await expect(page.getByRole("heading", { name: "All rituals" })).toBeVisible();
  const productLink = page.getByRole("heading", { name: "Brahmi & Bhringraj Ritual Oil" });
  await expect(productLink).toBeVisible();
  await productLink.click();

  // PDP: real variants, add to cart without a reload.
  await page.waitForURL("**/products/brahmi-bhringraj-ritual-oil");
  await expect(page.getByRole("heading", { level: 1, name: "Brahmi & Bhringraj Ritual Oil" })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  // The cart icon count updates without a reload.
  await expect(page.getByRole("button", { name: /Open cart, 1 item/ })).toBeVisible();

  // Cart page shows the line and totals.
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: "Your ritual" })).toBeVisible();
  await expect(page.getByText("Brahmi & Bhringraj Ritual Oil").first()).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();

  // Checkout: guest contact + address, COD (no gateway keys in test env).
  await page.waitForURL("**/checkout");
  await page.getByLabel("Email", { exact: true }).fill("e2e-guest@example.com");
  await page.getByLabel("Full name").fill("E2E Guest");
  await page.getByLabel("Mobile").fill("9876543210");
  await page.getByLabel("Address line 1").fill("12 Test Lane");
  await page.getByLabel("City").fill("Bengaluru");
  await page.getByLabel("State").fill("Karnataka");
  await page.getByLabel("PIN code").fill("560001");

  // Shipping options come from the live quote.
  await expect(page.getByText("Standard", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Cash on delivery").first()).toBeVisible();

  await page.getByRole("button", { name: "Place order" }).click();

  // Confirmation page with a real order number.
  await page.waitForURL("**/checkout/confirmation/OJ-*");
  await expect(page.getByRole("heading", { name: "Your ritual is confirmed." })).toBeVisible();
  await expect(page.getByText(/OJ-\d{4}-\d{6}/)).toBeVisible();
  await expect(page.getByText("To pay on delivery")).toBeVisible();
});

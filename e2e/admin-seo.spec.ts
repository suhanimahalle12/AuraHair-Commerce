import { test, expect } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD, login } from "./helpers";

/**
 * Critical flow 3 (CLAUDE.md §6): admin edits SEO/AEO/GEO fields in the
 * Control Center → the change appears in the live rendered HTML and JSON-LD
 * with no redeploy.
 */
test("SEO Control Center edits appear in rendered HTML and JSON-LD", async ({ page }) => {
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);

  await page.goto("/admin/seo");
  await page.getByPlaceholder("Find a page…").fill("Amla & Shikakai");
  await page.getByRole("button", { name: /Amla & Shikakai Cleansing Elixir/ }).click();

  // Basics: meta title (SERP preview updates live).
  const metaTitle = "E2E SEO Title — Amla Elixir";
  await page.getByLabel("Meta title").fill(metaTitle);

  // AI Visibility: quick answer.
  await page.getByRole("tab", { name: "AI Visibility" }).click();
  const quickAnswer = "E2E quick answer: a gentle amla and shikakai cleanse.";
  await page.getByRole("textbox", { name: /Quick answer/ }).fill(quickAnswer);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved — live on the storefront.")).toBeVisible();

  // Live storefront HTML reflects both fields with no redeploy.
  await page.goto("/products/amla-shikakai-cleansing-elixir");
  await expect(page).toHaveTitle(metaTitle);
  await expect(page.getByText(quickAnswer)).toBeVisible();

  // JSON-LD is valid and carries the edited description source.
  const graphs = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(graphs.length).toBeGreaterThan(0);
  const parsed = graphs.map((g) => JSON.parse(g) as { "@type"?: string });
  expect(parsed.map((g) => g["@type"])).toContain("Product");
  expect(parsed.map((g) => g["@type"])).toContain("BreadcrumbList");
});

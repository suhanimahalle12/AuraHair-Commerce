/* eslint-disable no-console -- local check script, console is its UI */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage();

page.on("console", (m) => { if (m.type() === "error") console.log("[console error]", m.text()); });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
page.on("requestfailed", (r) => console.log("[reqfailed]", r.url(), r.failure()?.errorText));
page.on("response", async (res) => {
  if (res.url().includes("/api/admin/profile")) {
    let body = ""; try { body = await res.text(); } catch {}
    console.log("[response]", res.request().method(), res.status(), body);
  }
});

await page.goto(`${BASE}/account/login`);
await page.fill('input[name="email"]', "admin@ojas.in");
await page.fill('input[name="password"]', "OjasOwner!2026");
await page.click('button[type="submit"]');
await page.waitForURL((u) => !u.toString().includes("/account/login"), { timeout: 20000 });

await page.goto(`${BASE}/admin/profile`);
await page.waitForSelector("text=Account details", { timeout: 15000 });

const nameField = page.locator("text=Name").first().locator("xpath=following::input[1]");
console.log("current name value:", await nameField.inputValue());

// Mimic a user: click into field, select all, type new value.
await nameField.click();
await nameField.press("Control+A");
await nameField.type("Chat Test Name", { delay: 60 });
console.log("value after typing:", await nameField.inputValue());

const saveBtn = page.getByRole("button", { name: /save changes/i });
console.log("disabled before click:", await saveBtn.isDisabled());
await saveBtn.click();
console.log("clicked. waiting...");
await page.waitForTimeout(2500);
console.log("toast:", await page.locator("[aria-live='polite']").innerText());
console.log("value right after click+wait:", await nameField.inputValue());

await page.reload();
await page.waitForSelector("text=Account details", { timeout: 15000 });
console.log("value after reload:", await page.locator("text=Name").first().locator("xpath=following::input[1]").inputValue());

await browser.close();

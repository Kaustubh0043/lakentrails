// Run with Playwright against a local Webpack production build.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const origin = process.env.BASE_URL || "http://127.0.0.1:3000";
const moments = [
  ["christmas-2026", "2026-12-25T10:30:00Z", 2],
  ["new-year-checkin", "2026-12-31T10:00:00Z", 1],
  ["new-year-midnight", "2026-12-31T18:30:00Z", 0],
];

test("IST celebrations on a US clock", async t => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  for (const [id, instant, timers] of moments) {
    await t.test(id, async () => {
      const page = await browser.newPage({ timezoneId: "America/Los_Angeles" });
      await page.route("**/*", route => new URL(route.request().url()).origin === origin
        ? route.continue() : route.abort());
      const target = Date.parse(instant);
      const overlay = page.locator("[data-celebration]");
      // Keep native timeouts running across the last second.
      await page.clock.setFixedTime(new Date(target - 1000));
      await page.goto(origin + "/events?preview=" + id, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(n => {
        const active = document.querySelectorAll('[role="timer"]');
        return active.length === n && !document.querySelector('[role="timer"]')?.textContent.includes("--");
      }, timers);
      assert.equal(await overlay.count(), 0);
      assert.equal(await page.getByText("Preview celebrations").count(), 0);
      await page.clock.setFixedTime(new Date(target));
      await overlay.waitFor({ timeout: 5000 });
      assert.equal(await overlay.getAttribute("data-celebration"), id);
      await page.waitForFunction(n => document.querySelectorAll('[role="timer"]').length === n, Math.max(0, timers - 1));
      await page.keyboard.press("Escape");
      await overlay.waitFor({ state: "detached" });
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1200);
      assert.equal(await overlay.count(), 0);
      await page.close();
    });
  }
});

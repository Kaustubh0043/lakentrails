// Run against a local production build with Playwright installed.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const { chromium, webkit } = createRequire(import.meta.url)("playwright");
const origin = process.env.BASE_URL || "http://127.0.0.1:3000";
const moments = [
  ["christmas-2026", "2026-12-24T18:30:00Z", 2, 2],
  ["new-year-checkin", "2026-12-31T10:00:00Z", 1, 0],
  ["new-year-midnight", "2026-12-31T18:30:00Z", 0, 0],
];

for (const mobile of [false, true]) {
  test(mobile ? "Mobile WebKit" : "Desktop Chrome", async t => {
    const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: "chrome" });
    t.after(() => browser.close());
    const page = await browser.newPage({
      timezoneId: "America/Los_Angeles", isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 375, height: 812 } : { width: 1366, height: 768 },
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(8000);
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.startsWith("/api/") ? route.continue() : route.abort();
    });
    await page.addInitScript(() => {
      localStorage.setItem("lnt-privacy-v1", JSON.stringify({ version: 1, analytics: false, maps: false }));
      Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
      Object.defineProperty(navigator, "clipboard", { value: {
        writeText: async text => { window.copied = text; },
      } });
    });
    const overlay = page.locator("[data-celebration]");
    const snow = page.locator("[data-christmas-snow]");
    const button = name => page.getByRole("button", { name, exact: true });
    const click = name => button(name).dispatchEvent("click");
    const tick = async ms => {
      await page.clock.fastForward(ms);
      await page.waitForTimeout(100);
    };
    const open = async (instant, path = "/events") => {
      await page.clock.setSystemTime(new Date(instant));
      await page.goto(origin + path, { waitUntil: "load" });
      await page.waitForTimeout(mobile ? 900 : 300);
      await page.clock.setSystemTime(new Date(instant));
      await tick(100);
      assert.equal(await button("Preview celebrations").count(), 0);
    };
    await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-01T00:00:02Z"));
    for (const [id, iso, before, after] of moments) {
      await t.test(id, async () => {
        const target = Date.parse(iso);
        await open(target - 1100);
        assert.equal(await overlay.count(), 0);
        assert.equal(await page.locator('[role="timer"]').count(), before);
        await tick(1050);
        await overlay.waitFor();
        assert.equal(await overlay.getAttribute("data-celebration"), id);
        assert.equal(await overlay.locator("button").count(), 2);
        await tick(1100);
        assert.equal(await page.locator('[role="timer"]').count(), after);
        await click("Share Wishes");
        await click("Copy message");
        const text = await page.evaluate(() => window.copied);
        assert.ok(text.includes("Lake N Trails") && text.includes("https://lakentrails.in"));
        assert.equal(new URL(await overlay.locator("a").getAttribute("href")).searchParams.get("text"), text);
        await tick(61000);
        assert.equal(await overlay.count(), 1);
        assert.equal(await button("Play animation").count(), 0);
        await click("Close sharing");
        await tick(58000);
        assert.equal(await overlay.count(), 1);
        await tick(1000);
        assert.equal(await overlay.count(), 0);
        await page.reload({ waitUntil: "load" });
        await page.waitForTimeout(300);
        await tick(100);
        assert.equal(await overlay.count(), 0);
        if (id === "christmas-2026") await snow.waitFor();

        // A new visitor during the grace period, then exactly at its end.
        await page.evaluate(key => localStorage.removeItem("lnt:celebration-seen:" + key), id);
        await open(target + 240000);
        await overlay.waitFor();
        await page.evaluate(() => Object.defineProperty(navigator, "share", {
          value: async data => { window.shared = data.text; },
        }));
        await click("Share Wishes");
        assert.equal(await page.evaluate(() => window.shared), text);
        await click("Dismiss celebration");
        await overlay.waitFor({ state: "detached" });
        if (id === "christmas-2026") await snow.waitFor();
        await page.evaluate(key => localStorage.removeItem("lnt:celebration-seen:" + key), id);
        await open(target + 300000);
        assert.equal(await overlay.count(), 0);
      });
    }
    await t.test("Christmas daytime, 4 PM check-in and midnight stop", async () => {
      await open("2026-12-25T06:30:00Z", "/about");
      await snow.waitFor();
      assert.equal(await snow.evaluate(c => getComputedStyle(c).pointerEvents), "none");
      await click("Disable snowfall");
      await open("2026-12-25T10:29:58Z");
      assert.equal(await snow.count(), 0);
      await click("Enable snowfall");
      await snow.waitFor();
      await tick(2500);
      assert.equal(await overlay.count(), 0);
      assert.equal(await page.locator('[role="timer"]').count(), 1);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await snow.waitFor({ state: "detached" });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await open("2026-12-25T18:29:58Z", "/book");
      await snow.waitFor();
      await tick(2000);
      assert.equal(await snow.count(), 0);
      assert.equal(await button("Disable snowfall").count(), 0);
    });
  });
}

// Run against a local production preview with Playwright WebKit installed.
// BASE_URL selects the instance. The concierge endpoint is mocked locally.
// node tests/trailmate/iphone-comparison.test.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

const { webkit } = createRequire(import.meta.url)("playwright");
const origin = process.env.BASE_URL || "http://127.0.0.1:3000";
const fixture = readFileSync(new URL("./iphone-comparison.md", import.meta.url), "utf8").trim().replaceAll("\r\n", "\n");
const cases = [
  fixture,
  ["```markdown", fixture, "```"].join("\n"),
  fixture.replaceAll("\n", "\\n"),
];
for (const file of process.argv.slice(2)) cases.push(readFileSync(file, "utf8"));

for (const width of [1366, 375, 390]) {
  test("TrailMate comparison at " + width, async () => {
    const browser = await webkit.launch();
    try {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        isMobile: width < 500,
        hasTouch: width < 500,
      });
      page.setDefaultTimeout(9000);
      let reply;
      await page.route("**/api/concierge", route =>
        route.fulfill(reply ? { json: { reply } } : { status: 503, json: {} })
      );
      await page.goto(origin + "/events", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Reject All" }).click();
      await page.getByRole("button", { name: "Ask TrailMate" }).click();
      const log = page.getByRole("log");
      const input = page.getByRole("textbox", { name: "Message TrailMate" });
      for (const [i, sample] of cases.entries()) {
        reply = sample;
        if (i === 0) await page.getByText("What packages do you offer?").click();
        else {
          await input.fill("Compare packages");
          await page.getByRole("button", { name: "Send message" }).click();
        }
        await log.locator("table").nth(i).waitFor();
        const table = log.locator("table").nth(i);
        assert.equal(await table.locator("tbody tr").count(), 2);
        if (i < 3) {
          assert.equal(await table.locator("th").count(), 4);
          assert.equal(await table.locator("strong").count(), 2);
          assert.equal(await log.getByRole("heading", { name: "Package Options" }).count(), i + 1);
          assert.equal(await log.locator('a[href="/book"]').count(), i + 1);
          assert.equal(await log.locator("em").count(), i + 1);
          if (width < 500) assert.ok(await table.evaluate(t => {
            const wrap = t.parentElement;
            return wrap.scrollLeft === 0 && wrap.scrollWidth <= wrap.clientWidth + 1 &&
              getComputedStyle(t).fontSize === "14px";
          }));
        }
        // WebKit includes the vertical scrollbar gutter in scrollWidth.
        assert.ok(await log.evaluate(el => el.scrollWidth <= el.offsetWidth));
        assert.ok(await table.evaluate(t => {
          const wrap = t.parentElement.getBoundingClientRect();
          const log = t.closest('[role="log"]').getBoundingClientRect();
          return wrap.left >= log.left && wrap.right <= log.right && wrap.width > 200;
        }));
      }
      if (width < 500) {
        reply = "| Package | Mon | Tue | Wed | Thu | Fri | Sat | Sun |\n" +
          "|---|---|---|---|---|---|---|---|\n| Stay | A | B | C | D | E | F | G |";
        await input.fill("Weekly comparison");
        await page.getByRole("button", { name: "Send message" }).click();
        const wide = log.locator("table").nth(cases.length);
        await wide.waitFor();
        assert.ok(await wide.evaluate(t => {
          const wrap = t.parentElement;
          if (wrap.scrollLeft !== 0) return false;
          wrap.scrollLeft = 50;
          return wrap.scrollLeft > 0;
        }));
      }
      reply = "### More information\n\n- **Meals**\n- Activities\n\n1. Choose\n2. Book\n\n[unsafe](javascript:alert%281%29) <img src=x>";
      await input.fill("Details");
      await page.getByRole("button", { name: "Send message" }).click();
      await log.locator("ol").waitFor();
      assert.equal(await log.locator("ul li").count(), 2);
      assert.equal(await log.locator("img, a[href^='javascript:']").count(), 0);
      reply = null;
      await input.fill("Test unavailable service");
      await page.getByRole("button", { name: "Send message" }).click();
      await log.locator("p").filter({ hasText: "temporarily unavailable" }).waitFor();
    } finally {
      await browser.close();
    }
  });
}

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  windowFor,
  priorWindow,
  retentionDays,
  metricDay,
  expiry,
  dayMs,
  rate,
} from "../../src/lib/management/window.ts";
import { referral } from "../../src/lib/management/metrics.ts";
import { permits, permissions } from "../../src/lib/management/permissions.ts";

test("rolling IST dates, exact expiry, bounded comparisons and ratios", () => {
  const now = Date.parse("2026-12-31T18:30:00Z");
  assert.equal(metricDay(now - 1), "2026-12-31");
  assert.equal(metricDay(now), "2027-01-01");
  assert.deepEqual(windowFor(30, metricDay(now)), {
    start: "2026-12-03",
    end: "2027-01-01",
  });
  assert.equal(expiry(now, 30).getTime() - now, 30 * dayMs);
  assert.equal(priorWindow("2026-12-03", "2027-01-01", "2026-12-03"), null);
  assert.deepEqual(priorWindow("2026-12-26", "2027-01-01", "2026-12-03"), {
    start: "2026-12-19",
    end: "2026-12-25",
  });
  assert.equal(rate(2, 3), "66.7%");
  assert.equal(rate(2, 0), "—");
  assert.equal(retentionDays({}), 0);
  for (const analyticsDays of [0, 30.1, 367, "30"])
    assert.equal(retentionDays({ analyticsDays }), 0);
});
test("attribution uses only recognized domains and campaign categories", () => {
  for (const [host, source] of [
    ["l.instagram.com", "Instagram"],
    ["web.whatsapp.com", "WhatsApp"],
    ["www.google.co.in", "Google"],
    ["instagram.com.invalid", "Referral"],
    ["", "Direct / unknown"],
  ])
    assert.equal(referral(host, "lakentrails.in", null), source);
  assert.equal(referral("", "lakentrails.in", "WhatsApp"), "WhatsApp");
  assert.equal(
    referral("", "lakentrails.in", "unknown campaign"),
    "Direct / unknown",
  );
});
test("management permissions and preferences remain role isolated", () => {
  const staff = ["list", "update", "calendar", "manual", "inbox", "read"];
  const owner = [
    "inventory",
    "privacy",
    "publish",
    "archive",
    "rollback",
    "export",
    "retry",
    "delivery",
    "settings",
    "account",
    "preferences",
    "audit",
  ];
  for (const key of Object.keys(permissions)) {
    assert.equal(permits("Staff", key), staff.includes(key));
    assert.equal(permits("Administrator", key), !owner.includes(key));
    assert(permits("Owner", key));
  }
  assert(!permits("Owner", "unknown"));
});

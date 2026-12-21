import test from "node:test";
import assert from "node:assert/strict";
import { verificationEmail, acknowledgement, ownerEmail } from "../../src/lib/bookingEmails.ts";
import { quote } from "../../src/lib/booking.ts";

test("owner notice links to sign-in without guest contact details", () => {
  const booking = { experience: "day-outing", checkIn: "2027-01-02",
    name: "Sample Guest", email: "sample@example.invalid", phone: "+919000000000",
    guests: { adults: 2, childrenAbove5: 0, childrenBelow5: 0, infants: 0, pets: 0 } };
  const email = ownerEmail("LNT-TEST", quote(booking), booking.checkIn);
  for (const body of [email.html, email.text]) {
    assert.ok(body.includes("https://lakentrails.in/admin"));
    assert.ok(body.includes("LNT-TEST") && body.includes("Day Outing Package"));
    for (const field of [booking.name, booking.email, booking.phone]) assert.ok(!body.includes(field));
  }
});

test("verification email has the same six digits and validity in both parts", () => {
  const email = verificationEmail("012345");
  for (const part of [email.html, email.text]) {
    assert.match(part, /012345/);
    assert.match(part, /five minutes/i);
  }
  assert.match(email.html, /cid:resort-mark/);
});

test("enquiry uses the estimate, encodes HTML and distinguishes confirmation", () => {
  const booking = { name: '<b>Guest & "Company"</b>', experience: "stay-package",
    checkIn: "2026-12-26", checkOut: "2026-12-31",
    guests: { adults: 2, childrenAbove5: 0, childrenBelow5: 0, infants: 0, pets: 0, isLargeEvent: false } };
  const email = acknowledgement({ booking, pricing: quote(booking), reference: "TEST-ONLY" });
  assert.ok(!email.html.includes(booking.name));
  assert.ok(email.html.includes("&lt;b&gt;Guest &amp; &quot;Company&quot;&lt;/b&gt;"));
  for (const part of [email.text, email.html]) {
    for (const expected of ["TEST-ONLY", "5 nights", "25,620", "not a confirmed reservation or a payment receipt"])
      assert.ok(part.includes(expected));
  }
});

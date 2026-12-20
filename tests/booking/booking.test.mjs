// node --experimental-strip-types --test tests/booking/booking.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingError, phoneNumber, quote } from "../../src/lib/booking.ts";

const stay = {
  name: "Sample Guest", email: "guest@example.invalid", phone: "+91 98765 43210",
  experience: "stay-package", notes: "", checkIn: "2026-12-26", checkOut: "2026-12-31",
  guests: { adults: 2, childrenAbove5: 0, childrenBelow5: 0, infants: 0, pets: 0, isLargeEvent: false },
};
const validate = changes => bookingError({ ...stay, ...changes }, "2026-12-14");

test("Indian mobile normalization and international format", () => {
  assert.equal(phoneNumber(stay.phone), "+919876543210");
  assert.equal(phoneNumber("68765-43210"), "+916876543210");
  assert.equal(phoneNumber("+44 7700 900123"), "+447700900123");
  for (const number of ["+91 5123456789", "912345", "98765432101", "9#76543210"])
    assert.equal(phoneNumber(number), "");
});

test("valid calendar days, checkout and guest constraints", () => {
  assert.equal(validate({}), "");
  for (const checkIn of ["2026-12-13", "2026-02-30", stay.checkOut, "2027-01-01"])
    assert.ok(validate({ checkIn }));
  assert.ok(validate({ checkOut: "2027-02-29" }));
  for (const diff of [{ adults: 0 }, { childrenAbove5: -1 }, { infants: 1.5 }, { pets: -1 }, { pets: 1.5 }, { pets: 50 }, { childrenBelow5: 48 }])
    assert.ok(validate({ guests: { ...stay.guests, ...diff } }));
  assert.equal(quote({ ...stay, guests: { ...stay.guests, isLargeEvent: true } }).total, null);
});

test("each pet is charged once for the entire stay or once for a day visit", () => {
  const guests = { ...stay.guests, pets: 2 };
  assert.equal(validate({ guests }), "");
  const overnight = quote({ ...stay, guests });
  assert.equal(overnight.subtotal, 24400 + 800);
  assert.equal(overnight.gst, 1260);
  assert.equal(overnight.total, 26460);
  const visit = quote({ ...stay, guests, experience: "day-outing", checkOut: stay.checkIn });
  assert.equal(visit.subtotal, 3600 + 400);
  assert.equal(visit.total, 4200);
});

test("checkout is excluded and rates vary across a five-night stay", () => {
  const result = quote(stay);
  assert.equal(result.subtotal, 2 * (2 * 2800 + 3 * 2200));
  assert.equal(result.gst, 1220);
  assert.equal(result.total, 25620);
  const allWeekend = quote({ ...stay, checkIn: "2026-12-25", checkOut: "2026-12-28" });
  assert.equal(allWeekend.total, 17640);
});

test("day visit uses published child rates, complimentary children and one pet charge", () => {
  const visit = { ...stay, experience: "day-outing",
    guests: { ...stay.guests, childrenAbove5: 1, infants: 1, pets: 1 } };
  assert.ok(validate(visit));
  for (const [date, expected] of [["2026-12-26", 4830], ["2026-12-28", 4095]]) {
    const booking = { ...visit, checkIn: date, checkOut: date };
    assert.equal(validate(booking), "");
    assert.equal(quote(booking).total, expected);
  }
});

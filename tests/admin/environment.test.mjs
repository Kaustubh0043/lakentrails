import test from "node:test";
import assert from "node:assert/strict";
import {
  databaseTarget,
  privateSetting,
  permittedRoles,
  deliveryAllowed,
} from "../../src/lib/bookingEnvironment.ts";
const name = "lakentrails_bookings_preview";
const preview = {
  VERCEL: "1",
  VERCEL_ENV: "preview",
  NODE_ENV: "production",
  TEST_BOOKING_ACCESS: name,
  TEST_BOOKING_MONGODB_URI:
    "mongodb+srv://fixture:example@cluster.mongodb.net/" + name,
};
test("environment scope and database permissions fail closed", () => {
  assert.equal(databaseTarget(preview)?.name, name);
  const production = {
    ...preview,
    VERCEL_ENV: "production",
    BOOKING_MONGODB_URI: preview.TEST_BOOKING_MONGODB_URI.replace(
      "_preview",
      "",
    ),
  };
  assert.equal(databaseTarget(production)?.name, "lakentrails_bookings");
  for (const override of [
    { VERCEL_ENV: "" },
    { VERCEL_ENV: "production" },
    { TEST_BOOKING_ACCESS: "" },
    { TEST_BOOKING_MONGODB_URI: production.BOOKING_MONGODB_URI },
    {
      TEST_BOOKING_MONGODB_URI: preview.TEST_BOOKING_MONGODB_URI + "?tls=false",
    },
    { TEST_BOOKING_MONGODB_URI: "mongodb://127.0.0.1:27017/" },
  ])
    assert.equal(databaseTarget({ ...preview, ...override }), null);
  const role = { db: name, role: "readWrite" };
  assert(permittedRoles(name, [role]));
  assert(
    !permittedRoles(name, [role, { ...role, db: "lakentrails_bookings" }]),
  );
  assert(!permittedRoles(name, [{ ...role, role: "readWriteAnyDatabase" }]));
  assert.equal(
    databaseTarget({ BOOKING_MONGODB_URI: production.BOOKING_MONGODB_URI }),
    null,
  );
});
test("production credentials and recipients cannot be inherited in preview", () => {
  for (const key of [
    "BOOKING_OTP_SECRET",
    "RESEND_API_KEY",
    "ADMIN_ACCOUNTS_JSON",
    "ADMIN_OWNER_EMAILS",
  ]) {
    assert.equal(
      privateSetting(key, { ...preview, [key]: "fixture" }),
      undefined,
    );
    assert.equal(
      privateSetting(key, {
        ...preview,
        [key]: "fixture",
        ["TEST_" + key]: "fixture",
      }),
      undefined,
    );
  }
  const env = { ...preview, TEST_MAIL_RECIPIENTS: "tester@example.invalid" };
  assert(!deliveryAllowed("owner@example.invalid", env));
  assert(!deliveryAllowed("tester@example.invalid", preview));
  assert(deliveryAllowed("tester@example.invalid", env));
});

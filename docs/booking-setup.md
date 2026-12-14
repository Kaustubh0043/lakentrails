# Booking enquiries

The portal can calculate estimates without credentials. Submissions require all five server-only settings in `.env.example`. Use a private development or preview scope for initial configuration.

1. Set up a [verified sending domain](https://resend.com/docs/dashboard/domains/introduction) in Resend. Publish the DNS records it supplies and wait for verification. Use an address on that domain for `BOOKING_FROM_EMAIL` and a [sending API key](https://resend.com/docs/dashboard/api-keys/introduction) for `RESEND_API_KEY`. Allow outbound HTTPS to api.resend.com. Set `BOOKING_REPLY_TO_EMAIL` to the monitored resort mailbox. Both templates default to the support address listed in the resort policies. Confirm inbox access with a test reply before launch.
2. Set `BOOKING_MONGODB_URI` to a dedicated connection with read/write and index creation permissions on `lakentrails_bookings`. Use persistent storage with backups. Keep the reviews connection unchanged. The application creates expiry indexes for the `limits` collection and unused challenges in `enquiries`, plus a unique index for submission fingerprints.
3. Generate 32 random bytes in a password manager, encode them as hex and set `BOOKING_OTP_SECRET`. Keep it stable across instances. Rotation invalidates sessions and changes deduplication fingerprints.
4. Obtain documented approval for each of the nine documents, contact details and optional marketing wording in the [canonical policy bundle](../src/lib/bookingPolicies.json). Keep `BOOKING_APPROVED_POLICY_SHA256` empty pending approval. Confirm actual publication dates before hashing. Only after sign-off, mark each approved document's `approved` flag true and archive that exact version. Rebuild all pages and PDFs. Set the server variable to the digest of that reviewed bundle, calculated from the project root.

```sh
node -e "console.log(require('node:crypto').createHash('sha256').update(JSON.stringify(require('./src/lib/bookingPolicies.json'))).digest('hex'))"
```

Retain the approved text with the digest. Mark any amended document as draft again and obtain fresh approval. Phase 6 digests are obsolete. The server refuses a draft even if its digest matches. The booking page links to the same policies used by the PDF routes. See the [compliance checklist](compliance-checklist.md) for operational responsibilities.

5. Restart the local development server and test over localhost. Production requires HTTPS on Vercel with its [trusted IP header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for). Other hosting needs a trusted proxy integration before enabling submissions. Verify both email types with a controlled inbox before release.

## Operations

- Find submitted records in `lakentrails_bookings.enquiries` using `{ "enquiry.reference": { "$exists": true } }`. Staff need to monitor this collection. Customer email does not alert staff. Limit access and agree a retention schedule for customer data.
- A saved enquiry has a reference, submission channel, normalized contact data, computed price, acceptance time and policy version. Acknowledgement status is `queued` if Resend accepted the message. This does not establish inbox delivery. Check Resend for bounces. Review `pending` and `unconfirmed` entries against provider activity before manual follow-up. Retries return the existing reference without sending another email. The [provider idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys) uses the enquiry reference.
- Codes expire after five minutes or five attempts. Resend cooldown is 60 seconds per email. Verification lasts 15 minutes and editing invalidates it. Per 15-minute window, limits are 5 send requests and 25 verification requests per email, 20 send requests and 90 total requests per IP. Local development shares a loopback quota.
- Charge ₹200 per pet per day outing or ₹400 per pet once per overnight stay. Keep the 5% GST estimate subject to accountant verification. Disclose holiday and special-event restrictions before taking payment. The form uses a single day for day outings and checkout-exclusive nights for stays. Groups of 50 or more require custom pricing.

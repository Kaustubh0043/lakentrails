# Lake N Trails management

Use [the release runbook](v2.2-release-runbook.md) for the required TEST_ settings in preview and development. The unprefixed settings below are production only.

## Private setup

1. Run `node scripts/admin-key.mjs <staff-email>` in a private interactive terminal once per authorized person. Give the random 256-bit key to that administrator through a password manager. The generator does not save it. Do not substitute memorable passwords.
2. Merge the printed email-to-digest entries into one JSON object in `ADMIN_ACCOUNTS_JSON`. Use lowercase emails. Only the SHA-256 digests belong on the server. Removing an entry or rotating its digest revokes the associated sessions on their next request.
3. Set `BOOKING_OWNER_EMAILS` to a comma-separated list of authorized recipients. This separate list grants no dashboard access. Leave it empty to disable delivery. Keep both variables server-only. Restart the local server after configuration.
4. Use the existing restricted booking connection, verified Resend sender and production HTTPS on Vercel. Login uses the platform-provided client IP. For development use localhost over HTTP. Production builds outside Vercel deny login unless a trusted address source is implemented. No reviews credentials are needed.
5. Set `ADMIN_OWNER_EMAILS` to the authorized bootstrap owners in the credential map. Existing unassigned accounts receive Administrator privileges. Review access and assign Staff where appropriate before opening access. See [V2.2 operations](v2.2-operations.md) for permissions and release gates.
6. Visit `/admin/login`. Sign out on shared devices. The session cookie is HTTP-only, SameSite Strict and Secure in production. Session records expire after eight hours. Login limits are six attempts per account and twenty per IP per fixed 15-minute window.

## Storage and operations

All collections are in `lakentrails_bookings`. The role needs read/write and index creation. `adminSessions` stores hashed random session identifiers with expiry. Login counters use the existing TTL-enabled `limits` collection. Unconverted OTP sessions are excluded from dashboard queries. Legacy enquiries appear as New until updated.

Edits append the administrator email, timestamp, previous status, new status and internal note under `admin.history` on the enquiry in the same atomic write. A stale revision returns a conflict. Refresh and review before resubmitting. Keep notes free of sensitive identification and payment details. Owners and Administrators may confirm manually after reviewing availability. See [reservation checks](v2.2-operations.md) for mandatory acknowledgements and hard limits. Status changes do not collect money or notify the guest.

Only a newly saved enquiry schedules owner mail. Each recipient gets a separate message with the reference and trip summary. The dashboard requires sign-in. Duplicate recipients are collapsed. A per-recipient claim under `ownerNotifications` and a stable Resend idempotency key prevent repeated delivery attempts. Queued means accepted by the provider. Check pending or unconfirmed entries against provider logs before manual follow-up. There is no automatic retry worker. The enquiry remains available if mail fails. Configure recipients before accepting traffic because old enquiries are not backfilled.

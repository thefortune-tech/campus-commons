# White-Box Review Matrix

| Endpoint | Guard | Role check | Ownership check | Mass assignment | Result |
|---|---|---|---|---|---|
| Go/GET health | None | N/A | N/A | N/A | Public health and DB liveness only |
| Go auth register/login/verify/resend | None intentionally | Public | N/A | DTO unknown-field rejection | Enumeration/rate-limit concerns documented |
| Go/GET me, logout | JWT | Active/user | Database token version | N/A | OK |
| Go/GET resources | None | Public | Inactive detail owner-only | N/A | OK |
| Go/my listings/create/status | JWT | USER/ADMIN implicit | Owner checks for status | Fixed fields | OK |
| Go reservation create | JWT | USER/ADMIN implicit | Rejects own resource | Fixed fields | OK |
| Go my/owner reservation lists | JWT | USER/ADMIN implicit | SQL filters caller | N/A | OK |
| Go approve/reject/cancel | JWT | Owner/requester | SQL ownership checks | N/A | OK |
| Nest health | None | Public | N/A | N/A | OK |
| Nest auth public endpoints | None intentionally | Public | N/A | Whitelist/forbid unknown fields | Enumeration/rate-limit concerns |
| Nest auth protected endpoints | JWT | Active/user | Caller ID from JWT | Fixed DTO fields | OK |
| Nest resources controller | JWT on whole controller | USER/ADMIN implicit | Owner checks mutation/status | Fixed DTO whitelist | OK |
| Nest reservation create/list/get/mutate | JWT | Requester/owner where applicable | Ownership checks in service | Fixed DTO whitelist | OK |
| Nest payment checkout/verify/history | JWT | Requester | Reservation ownership/payment ownership | No body for mutation | OK |
| Nest payment webhook | Public intentionally | Novac | Direct Novac verification | N/A | Source/cryptographic authentication concern |
| Nest private/public profiles | JWT | USER/ADMIN implicit | Private user ID from JWT; public profile | Fixed DTO whitelist | Public profile is allowlisted |
| Nest notifications | JWT | USER/ADMIN implicit | Notification ID plus caller ID | N/A | OK |

## Authentication

- Password hashes use bcrypt cost 12 in both implementations.
- JWT expiry is 1 hour; token version invalidates sessions after logout/password reset/password change.
- Verification codes are random 6-digit values with five-attempt and 10-minute limits.
- Password reset tokens are 32-byte random values with SHA-256 storage and 15-minute expiry.
- No login, reset, resend or forgot-password throttling or lockout was identified.
- No refresh-token mechanism exists.
- Registration and resend flows can disclose account state through different HTTP statuses/messages in NestJS and Go.

## Input and frontend

- NestJS has global DTO validation, whitelist and forbidden unknown fields.
- Go has strict JSON decoding for request bodies and explicit field/length checks.
- No raw SQL concatenation with request values was found: dynamic resource filters use PostgreSQL placeholders.
- No uploads, command execution, unsafe deserialization, server-side URL fetches from user input, or confirmed XSS sinks were found.
- No real secrets or live `.env` files were found.
- No frontend is present in this repository; browser token storage is out of scope.

## API/business logic

- The NestJS reservation conflict check is separate from reservation creation and is not wrapped in a transaction.
- The NestJS payment initiation performs a successful-payment check before creating a payment record without an enclosing transaction.
- Several NestJS/Go list operations return potentially unbounded collections (reservation lists, owner lists, payment history).
- Go has explicit row locking for resource and reservation state changes.
- Payment amount and currency are checked server-side before fulfilment.

## Privacy

Collected personal data: name, email, optional phone, bio, profile image URL, reservation dates and payment records.
Storage: PostgreSQL.
Exposure: private profile, owner/requester reservation views, public profiles and notification records.
Retention: no retention policy or automated purge job identified.
Deletion: no account deletion or personal-data export/deletion endpoint identified.
NDPA 2023: owner/legal counsel review is needed for lawful basis, purpose limitation, retention, data-subject rights, security safeguards and breach-response procedures. This is a compliance gap for owner review, not an exploit finding.

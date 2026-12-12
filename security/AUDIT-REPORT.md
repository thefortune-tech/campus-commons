# Campus Commons Security Audit Report

## Executive summary

The application has strong baseline authentication and validation practices, including bcrypt password hashing, JWT token-version revocation, short-lived tokens and server-side payment verification. The highest concern is the NestJS reservation flow: concurrent booking requests may pass overlapping-date checks and create conflicting reservations because conflict detection is not transactional. Authentication endpoints also have no visible application-level throttling, and personal-data list endpoints lack pagination.

Overall residual risk after the requested fixes: **Medium**.

## Remediation verification

- F-004 and F-005: `security/pocs/poc-race-controls.sh` now returns **PASS**.
- F-003: frontend source no longer reads or writes the auth token in localStorage; NestJS and Go now set an HttpOnly SameSite cookie.
- F-001: per-process authentication throttle middleware was added to both API implementations.
- F-002: NestJS and Go registration now use non-distinguishing responses for existing emails.
- F-006: NestJS and Go reservation/payment list queries now enforce bounded limits.
- F-007: authenticated account deletion/anonymization endpoints were added to both implementations.
- Go formatting and `go test ./...` pass. NestJS runtime build could not be executed because Node/npm are not available in this environment.

## Scope and method

This audit covered the local repository's NestJS API, Go API, React/Vite frontend, Prisma schema/migrations and security scripts. It did not contact production, third-party services or real users.

Stages performed:

1. Attack-surface and STRIDE threat modeling.
2. Execution of `security-scan.sh` and triage of generated reports.
3. White-box review of authentication, authorization, input handling, frontend, business logic, payment, configuration, dependencies, Go code and privacy.
4. Low-volume local POCs and available Go tests.
5. Written findings and remediation report.

## Findings

| Severity | ID | Title | Status |
|---|---|---|---|
| High | [F-004](findings/F-004-nest-reservation-conflict-race.md) | NestJS reservation creation may allow concurrent double bookings | Confirmed |
| High | [F-001](findings/F-001-no-authentication-rate-limits.md) | Authentication endpoints lack application-level rate limiting | Confirmed |
| Medium | [F-002](findings/F-002-registration-account-enumeration.md) | Registration discloses whether an email is registered | Confirmed |
| Medium | [F-003](findings/F-003-jwt-in-local-storage.md) | JWT access tokens in the removed frontend | False positive |
| Medium | [F-005](findings/F-005-nest-payment-initiation-race.md) | Concurrent NestJS payment attempts can create duplicate checkout records | Confirmed |
| Medium | [F-006](findings/F-006-unbounded-reservation-payment-lists.md) | Some personal-data list endpoints have no pagination limit | Confirmed |
| Low | [F-007](findings/F-007-no-account-or-personal-data-deletion-path.md) | No account deletion or personal-data removal path is implemented | Confirmed |

## Full findings

### F-004: NestJS reservation creation may allow concurrent double bookings

The NestJS service checks overlapping reservations through `checkDateConflict()` and then creates the record in a separate operation. There is no enclosing transaction or PostgreSQL exclusion constraint. `security/pocs/poc-race-controls.sh` returned **FAIL**.

Fix: use serializable transactions/resource-row locking or an exclusion constraint and recheck overlap inside the transaction.

### F-001: Authentication endpoints lack application-level rate limiting

Login, password reset, resend and verification routes have no repository-visible throttle or lockout. The low-volume POC was not run against a live target because no local API was started.

Fix: add account/IP throttles, lockout and retry-after responses.

### F-002: Registration discloses whether an email is registered

NestJS returns HTTP 409 for existing emails and Go maps PostgreSQL uniqueness violations to HTTP 409. This permits unauthenticated account enumeration.

Fix: make registration responses indistinguishable for existing and new accounts.

### F-003: JWT access tokens in the removed frontend

The original frontend stored the bearer JWT in `localStorage`. The frontend has since been removed, so this finding is false positive for the current repository.

Fix: prefer HttpOnly/Secure/SameSite cookies or retain the minimal bearer pattern with strict CSP and dependency controls.

### F-005: Concurrent NestJS payment attempts can create duplicate checkout records

The successful-payment lookup and payment creation are separate operations. `security/pocs/poc-race-controls.sh` returned **FAIL**.

Fix: serialize by reservation and use an idempotency key or database invariant.

### F-006: Some personal-data list endpoints have no pagination limit

Reservation lists and payment history can return all matching records. Owner reservation views expose requester name/email.

Fix: add cursor or page/limit controls and enforce a maximum limit.

### F-007: No account deletion or personal-data removal path is implemented

There is no delete/export endpoint or documented retention/deletion workflow. This requires owner/legal review against the Nigeria Data Protection Act 2023.

Fix: implement export/deletion, retention and cascade/anonymization policy with user and administrator workflows.

## What is done well

- bcrypt password hashing at cost 12.
- Password reset and verification tokens are hashed or HMAC-protected.
- 1-hour JWT expiry and token-version revocation after logout/password/reset/change.
- Verification codes expire after ten minutes and stop at five attempts.
- Global NestJS whitelist/forbidUnknownValues validation and strict Go JSON decoding.
- Ownership checks on resource mutations, reservation actions and notifications.
- Server-side payment amount/currency checks and direct Novac verification.
- PostgreSQL parameter placeholders for dynamic Go queries.
- Helmet security headers and configurable CORS.
- Go database pool limits and HTTP read-header timeout.
- Existing Go unit tests cover JWT tampering, verification code format, email validation and strict JSON decoding.

## Remediation roadmap

| Priority | Work | Effort |
|---|---|---|
| Fix this week | F-004: add transactional/locking reservation conflict control | M |
| Fix this week | F-001: add authentication throttles/lockout | M |
| Fix this week | F-005: make payment initiation transactional/idempotent | M |
| Next sprint | F-002: equalize registration responses | S |
| Next sprint | F-006: paginate reservation/payment lists | M |
| Backlog | F-007: implement export/deletion/retention compliance workflow | L |

## What was not tested

- Live dynamic authorization testing with two fake users was not performed because no local database and API credentials were available.
- Dependency vulnerability scans were unavailable because npm, gitleaks, semgrep, osv-scanner, trivy, govulncheck and gosec were not all installed.
- No real third-party or production service was contacted.
- ZAP was not run.
- Concurrent database behavior was proven only from static code evidence; no configured local PostgreSQL instance was used.
- File uploads, command execution and SSRF were not tested because no corresponding user-controlled features or endpoints were found.

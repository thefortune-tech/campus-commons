# STRIDE Threat Model

| # | Risk | STRIDE | Attack scenario | Existing control | Residual concern |
|---|---|---|---|---|---|
| 1 | Login brute force or credential stuffing | Spoofing/DoS | Repeated login attempts exhaust accounts or trigger work | bcrypt cost 12, generic login failure | No login, reset or resend throttling identified |
| 2 | Verification/reset enumeration and abuse | Information disclosure | Registration, resend or reset responses reveal account state | Generic forgot-password/resend responses in some flows | Registration returns email conflict; no resend throttling |
| 3 | Browser token theft | Spoofing | XSS or malicious dependency reads JWT from localStorage | Bearer-auth and 1-hour expiry | Token persisted in localStorage |
| 4 | Reservation double booking | Tampering/DoS | Concurrent NestJS create/approve requests pass conflict checks | Conflict query and Go row locks | NestJS conflict check is not an atomic transaction |
| 5 | Duplicate payment initiation | Financial integrity | Concurrent checkout calls create duplicate pending attempts | Successful-payment check and server amount calculation | NestJS lacks an enclosing transaction or database uniqueness for reservation plus pending payment |
| 6 | Reservation/payment status skipping | Elevation of privilege/Tampering | Caller tries handover or completion without required state | State checks and ownership checks | Missing explicit race-safe state transitions on some NestJS updates |
| 7 | Notification/payment/resource IDOR | Information disclosure/Tampering | User substitutes another object's ID | Many ownership queries, guards and owner checks | Runtime coverage is incomplete for every endpoint and implementation |
| 8 | Webhook replay or forgery | Tampering | Forged or replayed payment notification changes local status | Direct provider verification, but IP allowlist only | Production source IP filtering is not cryptographic authentication |
| 9 | Unbounded account/data enumeration | Information disclosure/DoS | Large NestJS reservation/payment/profile result sets | Notifications limited to 50; resource pagination | Several findMany endpoints have no page limit |
| 10 | Dependency or configuration compromise | Repudiation/Tampering/DoS | Vulnerable dependency or committed secret enables compromise | .env ignored, Helmet enabled | Automated dependency/secret results unavailable in this environment |

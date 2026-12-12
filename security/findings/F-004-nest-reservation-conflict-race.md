# F-004: NestJS reservation creation may allow concurrent double bookings

- Severity: High
- Status: Confirmed
- OWASP category: OWASP API4:2023 - Unrestricted Resource Consumption / CWE-367
- File and line:
  - `backend/src/reservations/reservations.service.ts:41-56`
  - `backend/src/reservations/reservations.service.ts:63-108`
- Description:
  The NestJS service checks for overlapping reservations and then creates the reservation in separate Prisma operations. No enclosing transaction or database exclusion constraint prevents two concurrent creations from passing the same check.
- Evidence:
  `checkDateConflict()` performs `findFirst`, and `create()` later calls `reservation.create` with no `$transaction` or serializable isolation.
- Impact:
  Concurrent users may reserve the same resource for overlapping periods.
- Reproduction steps:
  1. Use two fake local users and an approved resource.
  2. Send two local create requests for the same overlapping period concurrently.
  3. The static POC reports the missing enclosing transaction.
- Specific fix:
  Use a Prisma serializable transaction with resource-row locking or enforce overlap constraints through PostgreSQL advisory locking/exclusion constraints; recheck conflicts inside the same transaction.
- Regression test path:
  `security/pocs/poc-race-controls.sh`

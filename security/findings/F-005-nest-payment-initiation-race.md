# F-005: Concurrent NestJS payment attempts can create duplicate checkout records

- Severity: Medium
- Status: Confirmed
- OWASP category: OWASP API6:2023 - Unrestricted Access to Sensitive Business Flows / CWE-367
- File and line:
  - `backend/src/payments/payments.service.ts:110-117`
  - `backend/src/payments/payments.service.ts:133-158`
- Description:
  Payment initiation performs a successful-payment lookup and later creates a new pending payment in separate operations without a transaction or uniqueness constraint that prevents concurrent attempts for the same reservation.
- Evidence:
  `findFirst` checks for success, then `payment.create` creates another record. There is no reservation-level lock or unique pending/success constraint.
- Impact:
  Concurrent requests may initialize duplicate checkout attempts or complicate payment reconciliation.
- Reproduction steps:
  1. Use an approved local reservation owned by fake user A.
  2. Send concurrent checkout requests.
  3. The static POC reports the separate lookup/create sequence.
- Specific fix:
  Serialize payment initiation by reservation ID using a database transaction/advisory lock or add a database invariant for a single active payment attempt; make provider initiation idempotent.
- Regression test path:
  `security/pocs/poc-race-controls.sh`

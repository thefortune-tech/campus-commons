# F-006: Some personal-data list endpoints have no pagination limit

- Severity: Medium
- Status: Confirmed
- OWASP category: OWASP API4:2023 - Unrestricted Resource Consumption
- File and line:
  - `backend/src/reservations/reservations.service.ts:121-149`
  - `backend/src/payments/payments.service.ts:321-342`
  - `api-go/reservations.go:105-134`
- Description:
  Reservation and payment list endpoints return all matching records. Owner/requester reservations expose personal fields without list pagination.
- Evidence:
  NestJS calls `reservation.findMany` and `payment.findMany` without `take`/`skip`; Go queries reservations without limit/offset.
- Impact:
  Large accounts or record growth can cause oversized responses and database/memory pressure.
- Reproduction steps:
  1. Review the unaudited/omitted account with many fake local records.
  2. Call the list endpoint.
  3. Response size is unbounded by application pagination controls.
- Specific fix:
  Add validated page/limit parameters with a maximum limit, cursor pagination and bounded response fields.
- Regression test path:
  Add focused service tests that create or mock more than the limit and assert pagination metadata and maximum returned rows.

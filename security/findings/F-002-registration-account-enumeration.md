# F-002: Registration discloses whether an email is registered

- Severity: Medium
- Status: Confirmed
- OWASP category: OWASP API1:2023 - Broken Object Level Authorization / CWE-200
- File and line:
  - `backend/src/auth/auth.service.ts:73-76`
  - `api-go/auth.go:67-74`
- Description:
  Registration returns a distinct conflict response when the submitted email already exists, while only reset/resend paths attempt generic responses.
- Evidence:
  NestJS throws `409 Conflict` for an existing email. Go returns `409` on a PostgreSQL unique violation.
- Impact:
  An unauthenticated party can determine whether a campus email address owns an account.
- Reproduction steps:
  1. Submit registration with a known fake existing email to a local instance.
  2. Submit a new email.
  3. Compare the HTTP 409 response to the success response.
- Specific fix:
  Return the same high-level success response for both new and existing registration requests. Use out-of-band notification to explain duplicates only if operationally required.
- Regression test path:
  Add a Supertest or curl test that asserts identical status families and non-distinguishing messages for new and existing emails.

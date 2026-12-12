# F-003: JWT access tokens are stored in browser localStorage

- Severity: Medium
- Status: False positive
- OWASP category: OWASP Top 10 A05:2021 - Security Misconfiguration / CWE-922
- File and line:
  - `frontend/src/api.js:2-13`
- Description:
  This finding was based on the removed frontend implementation. The repository no longer contains a frontend or `localStorage` auth-token implementation.
- Evidence:
  The `frontend/` directory has been removed. No auth-token `localStorage` usage remains in the repository.
- Impact:
  No current impact because the vulnerable frontend implementation is no longer in scope.
- Reproduction steps:
  1. Confirm that `frontend/` is absent.
  2. Search source for auth-token `localStorage` usage.
  3. No finding remains.
- Specific fix:
  Prefer an HttpOnly, Secure, SameSite cookie with CSRF protection. If bearer localStorage is retained, keep token lifetime short and add a hardened CSP and dependency controls.
- Regression test path:
  Static frontend test asserting that auth tokens are not saved to `localStorage`.

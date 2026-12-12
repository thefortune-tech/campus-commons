# F-001: Authentication endpoints lack application-level rate limiting

- Severity: High
- Status: Confirmed
- OWASP category: OWASP API4:2023 - Unrestricted Resource Consumption
- File and line:
  - `backend/src/auth/auth.controller.ts:34-84`
  - `backend/src/auth/auth.service.ts:183-269`
  - `api-go/http.go:21-43`
  - `api-go/auth.go:286-318`
- Description:
  Login, password reset and resend/verification flows have no application-level per-IP or per-account throttle. Bcrypt adds cost but no lockout or limit exists.
- Evidence:
  The auth controllers expose public login/reset/resend methods; repository search found no throttle, rate-limit or lockout implementation. The Go router also has no middleware limiting auth handlers.
- Impact:
  Repeated credential guesses, reset abuse or verification/resend abuse can consume CPU and email capacity and increase account takeover risk.
- Reproduction steps:
  1. Start the local owned API.
  2. Run `security/pocs/poc-auth-rate-limit.sh` with `TARGET_URL=http://localhost:5001/api/v1`.
  3. The POC sends five fake login attempts and fails if none receive 429/403.
- Specific fix:
  Add a distributed or in-process rate limiter keyed by account and source IP; throttle login, forgot-password, reset, resend and verification attempts. Add retry-after responses and alerting.
- Regression test path:
  `security/pocs/poc-auth-rate-limit.sh`

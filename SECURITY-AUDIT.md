# Security audit and pen test playbook

Goal: find, prove, rank and fix the security problems in the whole project, then write the audit report.
Method: white-box review (AI reads the code) plus tool scans plus hands-on testing against a local or staging copy.
Every finding must be **proven or clearly marked unverified**. Leads from tools are not findings.

## Phase 0 - Scope and rules of engagement (do first, 15 minutes)
Create `security/SCOPE.md`:
```
Project: <name>            Auditor: <you>          Date: <date>
Authorised by: <owner / school / lead>  (written permission, even if it is just an email you keep)
In scope: frontend/, backend/, api-go/ (if present), database, CI config, dependencies, Docker/deploy files
Test targets: http://localhost:<port> and <staging URL if one exists>
Out of scope: production, real user data, third-party services (payment, email, hosting providers), denial-of-service,
              social engineering, physical access
Test data: two normal users (A and B), one admin, all fake
Rules: no destructive actions, no real user data touched, stop and report if you find live secrets or personal data
```
If you are not the owner, get the permission in writing before testing anything that is not your own local copy.

## Phase 1 - Set the agent's role
Paste at the start of every Copilot session (or save as `.github/instructions/security.instructions.md`):
```
You are a security reviewer doing an authorised audit of this repository. Read security/SCOPE.md first.
Rules: work on the local code and the local or staging targets in SCOPE.md only. Never touch production, never exfiltrate or print
real secrets (redact them as ****), never run destructive or high-volume tests.
Every finding needs: ID, title, severity, file and line, evidence, impact, reproduction steps (or "unverified"),
and a specific fix. Do not report style issues. Do not invent vulnerabilities: if you cannot show the code path, say "possible, unverified".
Write each finding to security/findings/<ID>-<slug>.md using the template in SECURITY-AUDIT.md.
```

## Phase 2 - Recon and threat model
```
Map this project's attack surface. Read the repo and write security/00-attack-surface.md with:
1) every route/endpoint (method, path, auth required, roles allowed, input sources, DB access) as a table,
2) every place user input enters (body, query, params, headers, cookies, file uploads, webhooks),
3) the auth design (login, token/session type, expiry, refresh, password reset, email verification, roles),
4) data stores and what sensitive data each holds (passwords, emails, tokens, personal data),
5) third-party services and secrets used, 6) trust boundaries and a short data-flow diagram in Mermaid.
List what you could not determine as "unknown".
```
```
From security/00-attack-surface.md write security/01-threat-model.md using STRIDE: for each component list realistic threats,
how likely, how bad, and which Phase 3 test will check it. Rank the top 10 risks for this app.
```

## Phase 3 - Automated scans
```bash
bash security-scan.sh                      # static, dependency, secret and pattern scans
TARGET_URL=http://localhost:5173 bash security-scan.sh   # adds an OWASP ZAP baseline (local/staging you own only)
```
Install what is missing: gitleaks, semgrep (`pipx install semgrep`), osv-scanner, trivy, govulncheck, gosec.
Then triage with the agent:
```
Read every file in security/reports/. For each tool result decide: real, false positive, or needs manual test.
For real ones, check the actual code path, remove duplicates, and write findings. Output a triage table
(tool, item, verdict, reason). Redact any secret you see.
```

## Phase 4 - White-box review, one area at a time (the prompt pack)
Run each prompt as its own task. Findings go to security/findings/.

**4.1 Authentication**
```
Review authentication end to end. Check: password hashing algorithm and cost (argon2id or bcrypt >= 12), login and reset rate limiting,
account enumeration in login/register/reset responses and timing, JWT or session secret strength and where it is stored,
token expiry and refresh/revocation, cookie flags (HttpOnly, Secure, SameSite), password reset token entropy, single use and expiry,
email verification, OTP handling, MFA for admins, logout invalidation, brute-force protection, default or seeded credentials.
```
**4.2 Authorization (the most common serious bugs)**
```
Review authorization on EVERY endpoint in security/00-attack-surface.md. For each, check: is a guard applied, is the role check correct,
and does the handler verify the resource belongs to the caller (object-level: user A reading or editing user B's data by changing an id).
Look for IDOR/BOLA, missing guards on new routes, role checks done only in the frontend, mass assignment (client can set role, ownerId,
isAdmin, status), admin routes reachable by normal users, and horizontal and vertical privilege escalation. Output an endpoint-by-endpoint matrix.
```
**4.3 Injection and input handling**
```
Find every place user input reaches a database query, shell, file path, URL fetch, template, or HTML. Check Prisma raw queries and any string-built SQL,
DTO validation (whitelist unknown fields, types, lengths), NoSQL or ORM operator injection through query params, path traversal, SSRF on any
server-side fetch, open redirects, regex DoS, and unsafe deserialization. Show the exact input-to-sink path for each finding.
```
**4.4 Frontend**
```
Review the React/Vite frontend for: XSS (dangerouslySetInnerHTML, unsanitised markdown or rich text, href/src from user input, javascript: URLs),
tokens or sensitive data in localStorage, secrets in VITE_ variables or the bundle, source maps shipped to production, open redirects after login,
sensitive data in URLs, missing CSRF protection if cookies are used, third-party scripts without integrity, insecure postMessage, and client-side-only
access control. Also check what an attacker could learn from the built bundle.
```
**4.5 API and business logic**
```
Review the API for: excessive data exposure (password hashes, internal ids, emails of other users in responses), missing pagination limits,
no rate limiting on expensive or sensitive endpoints, race conditions (double submit, check-then-act on shared resources), state-machine bypass
(skipping steps), broken business rules specific to this app (for example claiming, sharing, booking or deleting things you do not own),
file upload limits (type, size, content sniffing, storage path, public access), and webhook handling (source verification, replay, idempotency).
```
**4.5b Payments (only if present)**
```
Review the payment integration: amount and currency set server-side, verification with the provider before fulfilment, idempotent webhook handling,
reference uniqueness, webhook source checks, no secret keys in the frontend, refund and reversal handling, and no way to get value without a verified payment.
```
**4.6 Configuration and secrets**
```
Review configuration: committed secrets and .env files (also in git history), default or weak secrets, CORS (no wildcard with credentials),
security headers (helmet: CSP, HSTS, X-Content-Type-Options, frame protections), Swagger/OpenAPI or debug routes exposed in production,
verbose error messages and stack traces, logging of secrets or personal data, database user privileges (should not be superuser), TLS settings, Docker
(root user, exposed ports, secrets in image layers), CI/CD (secrets in logs, untrusted workflow triggers, unpinned actions).
```
**4.7 Dependencies and supply chain**
```
From security/reports/ and package manifests: list vulnerable and abandoned dependencies that are reachable in this app, suspicious install scripts,
unpinned versions, missing lockfiles. For each, say whether the vulnerable code path is actually used, and the minimum safe upgrade.
```
**4.8 Go service (if api-go exists)**
```
Review the Go service: unchecked errors, SQL built with string concatenation, missing context timeouts, goroutine and data races on shared state,
unbounded request bodies, SSRF, path traversal, weak randomness (math/rand for tokens), insecure TLS config, panics that crash the server, and
missing authentication between this service and the main backend.
```
**4.9 Privacy and data protection**
```
List all personal data collected, where it is stored, who can read it, how long it is kept, and whether it is exposed in logs, emails, API responses
or the frontend. Check for data minimisation, deletion and export paths, and consent notices. Flag gaps against the Nigeria Data Protection Act 2023
principles (lawful basis, purpose limitation, security, retention) for the project owner to review. This is not legal advice.
```

## Phase 5 - Prove it (dynamic and manual testing on LOCAL or STAGING)
Create two normal users and one admin. Ask the agent to write non-destructive tests, so every proven bug also becomes a regression test:
```
Read security/findings/. For each finding marked "unverified" or "possible", write a minimal automated test in security/pocs/
(supertest, Playwright or curl scripts) that runs only against the local target in SCOPE.md and proves or disproves it.
Use users A and B: for authorization bugs, show A succeeding against B's resource. Do not run anything destructive or high-volume.
Output PASS (not vulnerable) or FAIL (vulnerable) per test, and update each finding's status to confirmed or false positive.
```
Manual checks worth doing yourself with Burp Suite Community or OWASP ZAP (local/staging only):
- Replay requests as another user and with the token removed or expired.
- Change ids in every request (IDOR), add extra JSON fields (mass assignment), send huge bodies and unexpected types.
- Try login, register and reset flows with weird input and rapid repeats.
- Check response headers, cookies and CORS from a different origin.
- Upload odd file types and names if uploads exist.
- Look at the production build in the browser: network tab, sources, storage.

## Phase 6 - Rank and report
Severity (keep it simple and consistent):
| Level | Meaning | Examples |
|---|---|---|
| Critical | Full compromise or mass data loss, easy to exploit | auth bypass, SQL injection, exposed admin, leaked live secrets |
| High | Serious data exposure or account takeover | IDOR on user data, weak reset tokens, stored XSS |
| Medium | Needs conditions, or limited impact | missing rate limits, CSRF on sensitive actions, verbose errors |
| Low | Hardening gaps | missing headers, minor information leaks |
| Info | Best-practice notes | no impact alone |
Add a CVSS 3.1 or 4.0 score for Critical and High if you want a standard number.

Finding template, `security/findings/F-001-<slug>.md`:
```
# F-001 <Title>
Severity: High      Status: Confirmed / Unverified / False positive / Fixed / Retested
Category: OWASP A01 Broken Access Control (or API1 BOLA)       Component: backend/src/...
## Description
## Evidence (file:line, request/response with secrets redacted)
## Impact (what an attacker gains, who is affected)
## Reproduction steps
## Fix (specific code or config change)
## Regression test (path in security/pocs/)
```
Report generation prompt:
```
Read SCOPE.md, 00-attack-surface.md, 01-threat-model.md and every file in security/findings/. Write security/AUDIT-REPORT.md with:
1) executive summary (3 short paragraphs, plain language, overall risk rating), 2) scope and method (tools, dates, what was not tested),
3) findings summary table sorted by severity (ID, title, severity, status, component), 4) full findings, 5) what is done well,
6) remediation roadmap in three groups: fix this week (Critical/High), next sprint (Medium), backlog (Low/Info), each with effort S/M/L,
7) retest results, 8) appendix: tool versions, raw report references. Do not add findings that are not in security/findings/.
```
Then convert for the client: the doc skill or Pandoc can export Markdown to PDF or Word.

## Phase 7 - Fix and retest
One finding per prompt, Critical first:
```
Fix finding F-00X exactly as described. Make the smallest safe change, add or update the regression test in security/pocs/, run the project's tests
and security-scan.sh, and confirm the test now passes. Show the diff. Do not touch unrelated code.
```
After all fixes: run `bash security-scan.sh` again, rerun every poc, update finding statuses to Fixed/Retested, and add a "Retest" section to the report.

## Stack checklist (NestJS + Prisma + Postgres, React + Vite, optional Go)
NestJS
- [ ] Global `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`
- [ ] Guards applied globally (deny by default) with an explicit `@Public()` decorator for open routes
- [ ] `helmet`, rate limiting (`@nestjs/throttler`) with stricter limits on login, OTP, reset
- [ ] CORS locked to the real frontend origin, no `*` with credentials
- [ ] Swagger disabled or protected in production, stack traces hidden
- [ ] JWT secret from env, long and random, short access expiry, refresh rotation
- [ ] DTO `select`/serialisation so password hashes and internal fields never leave the API
Prisma and Postgres
- [ ] No `$queryRawUnsafe`, parameterised raw queries only
- [ ] App connects with a least-privilege DB user, not the owner or superuser
- [ ] Unique constraints and transactions where checks race (claims, bookings, balances)
- [ ] Backups exist and a restore has been tested
React and Vite
- [ ] No tokens in localStorage if avoidable (HttpOnly cookie preferred), no secrets in `VITE_` variables
- [ ] No `dangerouslySetInnerHTML` with user data, sanitise with DOMPurify if unavoidable
- [ ] Source maps not public in production, CSP set, dependencies audited
Operations
- [ ] Secrets in a secrets manager, `.env` never committed, history scanned
- [ ] HTTPS everywhere, HSTS, cookies Secure
- [ ] Logging without secrets or personal data, alerting on repeated auth failures
- [ ] Dependency updates on a schedule, CI runs `security-scan.sh`

## Definition of done
- Every endpoint appears in the authorisation matrix, every route has a test for "wrong user is denied".
- No open Critical or High findings. Every fixed finding has a passing regression test.
- Report delivered with scope, method, findings, fixes, retest results and what was not tested.

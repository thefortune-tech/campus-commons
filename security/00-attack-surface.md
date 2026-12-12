# Attack Surface

## API route inventory

The following tables combine the two implementations. `/api/v1` is the shared prefix.

### Go API

| Method | Path | Auth required | Roles | Input sources | Data accessed |
|---|---|---|---|---|---|
| GET | `/api/v1/health` | No | Public | None | Database liveness |
| POST | `/api/v1/auth/register` | No | Public | JSON body: name, email, password | User, verification code |
| POST | `/api/v1/auth/verify-email` | No | Public | JSON body: email, 6-digit code | User, verification code |
| POST | `/api/v1/auth/resend-code` | No | Public | JSON body: email | User, verification code |
| POST | `/api/v1/auth/login` | No | Public | JSON body: email, password | User password hash and role/status |
| GET | `/api/v1/auth/me` | Yes, bearer JWT | USER, ADMIN | Authorization header | Authenticated user and token version |
| POST | `/api/v1/auth/logout` | Yes, bearer JWT | USER, ADMIN | Authorization header | User token version |
| GET | `/api/v1/resources` | No | Public | Query: page, limit, categoryId, search | Active resources, categories, owner names |
| GET | `/api/v1/resources/categories` | No | Public | None | Resource categories |
| GET | `/api/v1/resources/my-listings` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller-owned resources |
| GET | `/api/v1/resources/{id}` | Conditional | Public/owner | Path id | Active resource or owner-only inactive resource |
| POST | `/api/v1/resources` | Yes, bearer JWT | USER, ADMIN | Authorization, JSON body: listing fields | Categories and user-owned resource |
| PATCH | `/api/v1/resources/{id}/status` | Yes, bearer JWT | USER, ADMIN | Authorization, path id, JSON status | Caller-owned resource |
| POST | `/api/v1/reservations/{resourceId}` | Yes, bearer JWT | USER, ADMIN | Authorization, path id, JSON dates | Resource and reservation |
| GET | `/api/v1/reservations/my-requests` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller's reservations |
| GET | `/api/v1/reservations/for-my-resources` | Yes, bearer JWT | USER, ADMIN | Authorization header | Reservations for caller-owned resources |
| PATCH | `/api/v1/reservations/{id}/approve` | Yes, bearer JWT | Caller-owned resource owner | Authorization, path id | Reservation and resource owner |
| PATCH | `/api/v1/reservations/{id}/reject` | Yes, bearer JWT | Caller-owned resource owner | Authorization, path id | Reservation and resource owner |
| PATCH | `/api/v1/reservations/{id}/cancel` | Yes, bearer JWT | Requester | Authorization, path id | Caller-owned reservation |

### NestJS API

| Method | Path | Auth required | Roles | Input sources | Data accessed |
|---|---|---|---|---|---|
| GET | `/api/v1/health` | No | Public | None | API health string |
| POST | `/api/v1/auth/register` | No | Public | JSON body: name, email, password | User, verification code |
| POST | `/api/v1/auth/verify-email` | No | Public | JSON body: email, code | User, verification code |
| POST | `/api/v1/auth/resend-code` | No | Public | JSON body: email | User, verification code |
| POST | `/api/v1/auth/login` | No | Public | JSON body: email, password | Password hash, JWT, user |
| POST | `/api/v1/auth/forgot-password` | No | Public | JSON body: email | User, reset token |
| POST | `/api/v1/auth/reset-password` | No | Public | JSON body: reset token, new password | Reset token, password hash, token version |
| POST | `/api/v1/auth/change-password` | Yes, bearer JWT | USER, ADMIN | Authorization, JSON current/new password | Password hash, token version |
| POST | `/api/v1/auth/logout` | Yes, bearer JWT | USER, ADMIN | Authorization header | Token version |
| GET | `/api/v1/auth/me` | Yes, bearer JWT | USER, ADMIN | Authorization header | Authenticated user |
| GET | `/api/v1/resources/categories` | Yes, bearer JWT | USER, ADMIN | Authorization header | Categories |
| GET | `/api/v1/resources/my-listings` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller-owned resources |
| GET | `/api/v1/resources` | Yes, bearer JWT | USER, ADMIN | Authorization, query page/limit/category/search | Active resources |
| POST | `/api/v1/resources` | Yes, bearer JWT | USER, ADMIN | Authorization, JSON listing fields | Categories and resource |
| GET | `/api/v1/resources/{id}` | Yes, bearer JWT | USER, ADMIN | Authorization, path id | Active resource or owner-only inactive resource |
| PATCH | `/api/v1/resources/{id}/status` | Yes, bearer JWT | USER, ADMIN | Authorization, path id, JSON status | Caller-owned resource |
| PATCH | `/api/v1/resources/{id}` | Yes, bearer JWT | USER, ADMIN | Authorization, path id, JSON listing fields | Caller-owned resource |
| POST | `/api/v1/reservations/{resourceId}` | Yes, bearer JWT | USER, ADMIN | Authorization, path id, JSON dates | Resource and reservation |
| GET | `/api/v1/reservations/my-requests` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller reservations |
| GET | `/api/v1/reservations/for-my-resources` | Yes, bearer JWT | USER, ADMIN | Authorization header | Owner reservations and requester PII |
| GET | `/api/v1/reservations/{id}` | Yes, bearer JWT | Requester or resource owner | Authorization, path id | Reservation, requester PII, resource |
| PATCH | `/api/v1/reservations/{id}/approve` | Yes, bearer JWT | Resource owner | Authorization, path id | Reservation |
| PATCH | `/api/v1/reservations/{id}/reject` | Yes, bearer JWT | Resource owner | Authorization, path id | Reservation |
| PATCH | `/api/v1/reservations/{id}/cancel` | Yes, bearer JWT | Requester | Authorization, path id | Reservation |
| PATCH | `/api/v1/reservations/{id}/handover` | Yes, bearer JWT | Resource owner | Authorization, path id | Reservation, payment status |
| PATCH | `/api/v1/reservations/{id}/confirm-receipt` | Yes, bearer JWT | Requester | Authorization, path id | Reservation |
| PATCH | `/api/v1/reservations/{id}/initiate-return` | Yes, bearer JWT | Requester | Authorization, path id | Reservation |
| PATCH | `/api/v1/reservations/{id}/confirm-return` | Yes, bearer JWT | Resource owner | Authorization, path id | Reservation |
| POST | `/api/v1/payments/reservations/{reservationId}/checkout` | Yes, bearer JWT | Requester | Authorization, path id | Reservation, resource, requester, payment |
| POST | `/api/v1/payments/{reference}/verify` | Yes, bearer JWT | Requester | Authorization, path reference | Payment and reservation |
| GET | `/api/v1/payments/my-payments` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller payments |
| POST | `/api/v1/payments/webhook` | No | Novac | JSON webhook body, source IP | Payment provider reference |
| GET | `/api/v1/profiles/me` | Yes, bearer JWT | USER, ADMIN | Authorization header | Private profile |
| PATCH | `/api/v1/profiles/me` | Yes, bearer JWT | USER, ADMIN | Authorization, JSON profile fields | Private profile |
| GET | `/api/v1/profiles/{userId}` | Yes, bearer JWT | USER, ADMIN | Authorization, path id | Public profile |
| GET | `/api/v1/notifications` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller notifications |
| GET | `/api/v1/notifications/unread-count` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller notification count |
| PATCH | `/api/v1/notifications/read-all` | Yes, bearer JWT | USER, ADMIN | Authorization header | Caller notifications |
| PATCH | `/api/v1/notifications/{id}/read` | Yes, bearer JWT | USER, ADMIN | Authorization, path id | Caller-owned notification |

## User input entry points

- HTTP JSON request bodies: registration, login, verification, password reset, profile/resource/reservation/payment DTOs.
- Path parameters: resource, reservation and user/profile/payment reference identifiers.
- Query parameters: resource page, limit, category ID and search text.
- HTTP headers: bearer Authorization, Origin and webhook source IP.
- Cookies: none identified.
- Uploads: none identified.
- Webhooks: Novac payment webhook body and source IP.
- Browser client: unknown after frontend removal.

## Authentication design

- NestJS: Passport JWT bearer tokens, signed with `JWT_SECRET`, access tokens signed for 1 hour, token version checked against database status. Logout and password changes/reset increment token version.
- Go: HS256 JWT bearer tokens signed with the shared secret, 1-hour expiry, token version and active status checked by middleware.
- Password storage: bcrypt cost 12 in both implementations.
- Verification: 6-digit random code, HMAC/SHA-256 storage, 10-minute expiry, five attempt limit.
- Password reset: NestJS-only 32-byte random token, SHA-256 storage, 15-minute expiry, single use, increments token version.
- Refresh tokens: none identified.
- Roles: `USER`, `ADMIN`; no role-guarded admin routes identified.

## Data stores and sensitive data

PostgreSQL stores users, password hashes, emails, phone numbers, names, bios, profile image URLs, resources, reservation dates/statuses, payment records/provider references, reset and verification codes/hashes, notifications and token versions.

## Third parties and secrets

- Novac payment API: public key and secret key.
- SMTP provider: host, account and app password.
- Neon/PostgreSQL connection strings.
- JWT signing secret.
- Frontend origin configuration.

## Data-flow diagram

```mermaid
flowchart LR
  Client[API client] -->|JWT or JSON| Go[Go API :5001]
  Client -->|Payment and supporting APIs| Nest[NestJS API :5000]
  Go -->|Parameterized SQL| PG[(PostgreSQL)]
  Nest -->|Prisma SQL| PG
  Nest -->|SMTP| Email[Email provider]
  Nest -->|Checkout and verification| Novac[Novac API]
  Novac -->|Webhook| Nest
  Novac -->|Hosted checkout redirect| Client
```

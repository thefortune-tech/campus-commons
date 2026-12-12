# Campus Commons

**A trusted campus resource-sharing and reservation platform powered by Novac Payments.**

Campus Commons helps students and campus communities discover, share, reserve, and pay for access to useful resources within their university environment.

Instead of allowing useful equipment and materials to remain idle, Campus Commons makes them accessible to people who need them through a structured reservation and payment process.

## The Problem

Students frequently need temporary access to resources such as projectors, cameras, tools, sports equipment, and academic materials. However, finding available resources, identifying trustworthy owners, agreeing on usage terms, and managing reservations can be difficult.

Campus Commons addresses this problem through a centralised platform for campus resource discovery, reservations, and payments.

## Core Features

### Authentication and Account Security
- User registration and login.
- Email verification using one-time verification codes.
- Password hashing.
- Password reset through email.
- JWT-based authentication.
- Protected API endpoints.

### Resource Management
- Create and manage resource listings.
- Organise resources by category.
- Set descriptions, locations, and daily rental prices.
- Activate, deactivate, or mark resources unavailable.
- Browse and search available resources.
- View public resource-owner profiles.

### Reservations
- Request a resource for a specified period.
- Allow resource owners to approve or reject requests.
- Prevent conflicting reservation periods.
- Allow requesters to cancel eligible reservations.
- Track reservation status and activity.

### Payments — Novac Integration
- Initiate checkout for approved reservations.
- Calculate payment amounts on the backend.
- Use Novac's hosted checkout experience.
- Verify transactions directly with Novac.
- Process payment notifications and webhook events.
- Maintain payment records and transaction statuses.

### Handover and Return
Campus Commons supports a two-sided resource handover process:

1. The owner confirms that the resource has been handed over.
2. The requester confirms receipt.
3. The requester initiates the return.
4. The owner confirms the returned resource.
5. The reservation is marked completed.

A successful verified payment is required before handover confirmation.

### Notifications
- Reservation request notifications.
- Approval and rejection notifications.
- Payment notifications.
- Handover and return notifications.
- Read and unread notification tracking.

### User Profiles
- View and update personal profile information.
- View public user profiles.
- View resource and reservation activity counts.

## Technology Stack

| Layer | Technology |
|---|---|
| Core API | Go (`api-go/`) |
| Existing payments and supporting API | NestJS 12 (`backend/`) |
| Languages | Go, TypeScript |
| Runtimes | Go, Node.js |
| Database | PostgreSQL |
| Database ORM | Prisma 7 |
| Database hosting | Neon |
| Authentication | JWT; Passport in NestJS |
| Password hashing | bcryptjs in NestJS; bcrypt in Go |
| Validation | class-validator, class-transformer |
| Email delivery | Nodemailer in NestJS; `net/smtp` in Go |
| Payment gateway | Novac |
| Security middleware | Helmet |
| Testing | Go testing, Vitest, Supertest |

## Architecture

The existing NestJS backend follows a modular architecture. Each major business capability is organised into its own module.

```text
backend/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── auth/
│   ├── notifications/
│   ├── payments/
│   ├── profiles/
│   ├── reservations/
│   ├── resources/
│   ├── prisma/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── prisma7.config.ts
├── package.json
└── .env.example
```

### Module Responsibilities

- **Auth:** Registration, login, email verification, password reset and JWT authentication.
- **Resources:** Resource listings, categories, search and ownership.
- **Reservations:** Booking requests, approval, cancellation, handover and return.
- **Payments:** Novac checkout, transaction verification and payment history.
- **Profiles:** Private and public user profile operations.
- **Notifications:** In-app notifications and read status.
- **Prisma:** Database access and lifecycle management.

The Go API owns authentication, resource discovery and listing, and reservation requests and decisions. It shares the existing PostgreSQL/Prisma schema and JWT secret. The NestJS service remains available for Novac payments and other workflows not yet moved to Go.

## Go API

The Go API uses the PostgreSQL database and tables defined by the existing Prisma migrations. Keep `JWT_SECRET` identical in the Go and NestJS environment files so tokens are compatible.

### Start the Go API

Apply the existing database migrations first, as described below. Configure the Go API:

```bash
cd api-go
cp .env.example .env
```

Set `DATABASE_URL` to the same pooled PostgreSQL connection used by the NestJS backend. Set `JWT_SECRET` to the same secret used by NestJS. Account registration also requires the SMTP settings; verification codes are sent by email.

```bash
go run .
```

The Go API listens on `http://localhost:5001/api/v1`; its health check is `/api/v1/health`.

## API Reference

All API endpoints use the `/api/v1` prefix. The Go API serves authentication and core resource/reservation flows; the NestJS API continues to serve payments and supporting workflows.

Go API base URL during local development:

`http://localhost:5001/api/v1`

Existing NestJS API base URL:

`http://localhost:5000/api/v1`

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register an account |
| POST | `/auth/login` | Log in |
| POST | `/auth/verify-email` | Verify email |
| POST | `/auth/resend-code` | Resend verification code |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/reset-password` | Reset password |

### Resources

| Method | Endpoint | Description |
|---|---|---|
| GET | `/resources` | Browse resources |
| GET | `/resources/categories` | List categories |
| GET | `/resources/my-listings` | View owned listings |
| GET | `/resources/:id` | View resource details |
| POST | `/resources` | Create a listing |
| PATCH | `/resources/:id` | Update a listing |
| PATCH | `/resources/:id/status` | Update resource availability |

### Reservations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/reservations/:resourceId` | Request a reservation |
| GET | `/reservations/my-requests` | View my requests |
| GET | `/reservations/for-my-resources` | View requests for owned resources |
| GET | `/reservations/:id` | View reservation details |
| PATCH | `/reservations/:id/approve` | Approve a request |
| PATCH | `/reservations/:id/reject` | Reject a request |
| PATCH | `/reservations/:id/cancel` | Cancel a request |
| PATCH | `/reservations/:id/handover` | Owner confirms handover |
| PATCH | `/reservations/:id/confirm-receipt` | Requester confirms receipt |
| PATCH | `/reservations/:id/initiate-return` | Requester initiates return |
| PATCH | `/reservations/:id/confirm-return` | Owner confirms return |

### Payments

| Method | Endpoint | Description |
|---|---|---|
| POST | `/payments/reservations/:reservationId/checkout` | Initiate checkout |
| POST | `/payments/:reference/verify` | Verify a transaction |
| GET | `/payments/my-payments` | View payment history |
| POST | `/payments/webhook` | Receive Novac webhook events |

### Profiles

| Method | Endpoint | Description |
|---|---|---|
| GET | `/profiles/me` | View my profile |
| PATCH | `/profiles/me` | Update my profile |
| GET | `/profiles/:userId` | View public profile |

### Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | Get notifications |
| GET | `/notifications/unread-count` | Get unread count |
| PATCH | `/notifications/read-all` | Mark all as read |
| PATCH | `/notifications/:id/read` | Mark one as read |

Protected endpoints require a JWT access token:

`Authorization: Bearer YOUR_ACCESS_TOKEN`

## Reservation and Payment Workflow

```mermaid
flowchart TD
    A[Requester discovers resource] --> B[Submits reservation request]
    B --> C[Owner reviews request]
    C -->|Reject| D[Reservation rejected]
    C -->|Approve| E[Reservation approved]
    E --> F[Requester initiates Novac checkout]
    F --> G[Novac processes payment]
    G --> H[Backend verifies transaction]
    H -->|Successful| I[Owner confirms handover]
    H -->|Unsuccessful| J[Payment remains unsuccessful]
    I --> K[Requester confirms receipt]
    K --> L[Requester initiates return]
    L --> M[Owner confirms return]
    M --> N[Reservation completed]
```

Payment status and reservation status are maintained separately. A browser redirect alone is not treated as proof of payment; transaction verification is performed by the backend.

## Getting Started

### Prerequisites

- Node.js (stable LTS recommended).
- npm.
- PostgreSQL database or a Neon PostgreSQL project.
- Novac developer account and API credentials.
- Gmail SMTP credentials or another configured SMTP provider.

### 1. Clone the Repository

```bash
git clone https://github.com/thefortune-tech/campus-commons.git
cd campus-commons/backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in the required values in `.env`. Never commit this file.

### 4. Configure the Database

Configure your Neon PostgreSQL connection strings.

- `DATABASE_URL`: Pooled database connection.
- `DIRECT_URL`: Direct database connection used by Prisma migrations.

Apply migrations:

```bash
npx prisma migrate deploy
```

Generate the Prisma client:

```bash
npx prisma generate
```

### 5. Start the Development Server

```bash
npm run start:dev
```

The NestJS API runs on:

`http://localhost:5000/api/v1`

Health check:

`http://localhost:5000/api/v1/health`

### 6. Build for Production

```bash
npm run build
npm run start:prod
```

## Environment Variables

The backend requires environment configuration for the database, authentication, email delivery and payments.

| Variable | Purpose |
|---|---|
| `PORT` | API server port |
| `NODE_ENV` | Runtime environment |
| `DATABASE_URL` | Pooled PostgreSQL connection |
| `DIRECT_URL` | Direct PostgreSQL connection |
| `JWT_SECRET` | JWT signing secret |
| `FRONTEND_URL` | Allowed frontend origin(s) |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP account username |
| `SMTP_APP_PASSWORD` | SMTP app password |
| `EMAIL_FROM` | Sender email address |
| `NOVAC_BASE_URL` | Novac API base URL |
| `NOVAC_PUBLIC_KEY` | Novac public API key |
| `NOVAC_SECRET_KEY` | Novac secret API key |
| `NOVAC_WEBHOOK_ALLOWED_IPS` | Optional webhook IP allowlist |

Use `.env.example` as the configuration template. Production credentials must be configured through the hosting provider's environment-variable settings.

## Payment Security

Campus Commons uses Novac's hosted checkout.

The backend:
- Calculates reservation charges.
- Creates payment records before initiating checkout.
- Verifies transactions with Novac.
- Checks transaction references, amounts and currencies.
- Avoids trusting browser redirects as payment confirmation.
- Handles repeated verification and webhook events safely.

Novac test credentials should be used during development. Production credentials and webhook configuration must be applied before accepting live payments.

## Testing and Quality

Available scripts:

```bash
npm run build
npm test
npm run test:e2e
npm run lint
```

The project has been manually exercised through two-account reservation and payment workflows during development. Automated test coverage and additional production validation remain ongoing quality tasks.

## Security Considerations

- Never commit `.env` files or credentials.
- Use strong JWT secrets.
- Keep Novac secret keys on the backend only.
- Validate incoming request data.
- Use authenticated and authorised operations for protected resources.
- Verify payment transactions directly with Novac.
- Configure production CORS origins and webhook IP restrictions.
- Use HTTPS in production.

## Project Status

Campus Commons is under active development as a campus resource-sharing and reservation API. The Go API handles core discovery, authentication, listing and reservation flows.

The existing NestJS API remains in place for payments and workflows not yet moved to Go. Production deployment and end-to-end validation against a configured database remain outstanding.

## Contributors

Built by **Team VEXORA** for a hackathon challenge involving the Novac Payment API.

---

**Campus Commons — Making campus resources more accessible through trusted sharing.**

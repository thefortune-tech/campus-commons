# Security Audit Scope

## In scope

- `backend/`: NestJS API, authentication, profiles, resources, reservations, notifications and Novac payments.
- `api-go/`: Go API, authentication, resource and reservation flows.
- `backend/prisma/`: database schema and migrations.
- Local build, test and configuration artifacts in this repository.
- Local and staging copies owned or controlled by the repository owner.

## Targets

- Local NestJS API at `http://localhost:5000/api/v1` (if started locally).
- Local Go API at `http://localhost:5001/api/v1` (if started locally).
- Local PostgreSQL database only. No real user data may be used.

## Out of scope

- Production deployments and production databases.
- Real Novac services, webhook endpoints and payment credentials.
- Gmail/SMTP delivery to real recipients.
- Third-party services and public internet endpoints.
- Destructive testing, denial-of-service, brute-force volume, and real account access.
- Generated dependencies and source code outside this repository.

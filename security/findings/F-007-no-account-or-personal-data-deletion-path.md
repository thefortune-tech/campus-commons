# F-007: No account deletion or personal-data removal path is implemented

- Severity: Low
- Status: Confirmed
- OWASP category: Privacy / Nigeria Data Protection Act 2023 compliance gap
- File and line:
  - `backend/prisma/schema.prisma:8-120`
  - `backend/src/profiles/profiles.controller.ts:24-46`
- Description:
  The application supports profile updates and account status fields but exposes no account deletion or personal-data export/erasure workflow.
- Evidence:
  No deletion endpoint or service method was found, and schema relations include personal data across users, reservations, payments and notifications.
- Impact:
  Users may lack a functional route to exercise data-removal rights, and administrators cannot demonstrate a documented retention/deletion process.
- Reproduction steps:
  1. Review the route inventory and profile/auth controllers.
  2. No delete/export endpoint exists.
- Specific fix:
  Add documented deletion and export workflows, legal-hold/retention rules, cascade/anonymization behavior, audit records and administrator procedures.
- Regression test path:
  Add authorization and integration tests for deletion, export and post-deletion data removal.

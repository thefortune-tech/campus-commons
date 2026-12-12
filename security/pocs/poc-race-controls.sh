#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if rg -n -U 'checkDateConflict\([\s\S]*?this\.prisma\.reservation\.create' \
  "$ROOT/backend/src/reservations/reservations.service.ts" >/dev/null; then
  echo "FAIL - NestJS reservation create performs a separate conflict check before create, without an enclosing transaction"
else
  echo "PASS - no separable NestJS reservation conflict-check/create pattern found"
fi

if rg -n 'existingSuccessfulPayment.*findFirst' \
  "$ROOT/backend/src/payments/payments.service.ts" >/dev/null &&
   rg -n 'payment\.create' "$ROOT/backend/src/payments/payments.service.ts" >/dev/null; then
  echo "FAIL - NestJS payment initiation separates successful-payment lookup from payment creation"
else
  echo "PASS - no separable NestJS successful-payment lookup/create pattern found"
fi

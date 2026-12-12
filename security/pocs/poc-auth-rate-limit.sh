#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${TARGET_URL:-http://localhost:5001/api/v1}"
RATE_LIMITED=false

for i in 1 2 3 4 5; do
  code="$(curl -s -o /dev/null -w '%{http_code}' \
    -H 'Content-Type: application/json' \
    -d '{"email":"audit-missing@example.invalid","password":"definitely-not-a-real-password"}' \
    "$BASE_URL/auth/login")"
  if [ "$code" = "429" ] || [ "$code" = "403" ]; then
    RATE_LIMITED=true
  fi
done

if [ "$RATE_LIMITED" = true ]; then
  echo "PASS - authentication requests received a throttle or lockout response"
else
  echo "FAIL - five low-volume login attempts received no 429/403 throttle response"
fi

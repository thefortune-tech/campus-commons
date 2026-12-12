#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${TARGET_URL:-http://localhost:5001/api/v1}"
: "${TOKEN_A:?Set TOKEN_A to a fake local user A JWT}"
: "${TOKEN_B:?Set TOKEN_B to a fake local user B JWT}"
: "${RESERVATION_B:?Set RESERVATION_B to user B's local reservation ID}"

a_code="$(curl -s -o /tmp/campus-a.out -w '%{http_code}' \
  -H "Authorization: Bearer $TOKEN_A" \
  "$BASE_URL/reservations/$RESERVATION_B")"
b_code="$(curl -s -o /tmp/campus-b.out -w '%{http_code}' \
  -H "Authorization: Bearer $TOKEN_B" \
  "$BASE_URL/reservations/$RESERVATION_B")"

rm -f /tmp/campus-a.out /tmp/campus-b.out

if [ "$a_code" = "403" ] || [ "$a_code" = "404" ]; then
  echo "PASS - user A received $a_code and cannot read user B's reservation"
elif [ "$a_code" = "200" ] && [ "$b_code" = "200" ]; then
  echo "FAIL - user A and user B both received 200 for user B's reservation"
else
  echo "FAIL - inconclusive authorization test (A=$a_code, B=$b_code)"
fi

#!/usr/bin/env bash
# Prod smoke для Calc 2.0 — только публичные маршруты, без секретов.
set -euo pipefail

BASE="${BASE_URL:-https://sonogyn-pro.ru}"
UA="SonoGyn-Calc2-Smoke/1.0"

echo "Base: $BASE"

curl -fsS -A "$UA" "$BASE/api/calcs2" | head -c 400
echo ""

for path in \
  /tools/calc/ob/pul \
  /tools/calc/ob/vte \
  /tools/calc/ob/gdm \
  /tools/calc/ob/pph \
  /tools/calc/gyn/figo \
  /tools/calc/gyn/roma \
  /tools/calc/gyn/lab-indices; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" -A "$UA" "$BASE$path")
  echo "$path → $code"
  test "$code" = "200"
done

curl -fsS -A "$UA" -X POST "$BASE/api/calcs2" \
  -H "Content-Type: application/json" \
  -d '{"tool":"homa","payload":{"insulinMiuL":12,"glucoseMmolL":5.2}}' | head -c 300
echo ""
echo "OK"
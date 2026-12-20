#!/usr/bin/env bash
# ============================================================
# scripts/warmup-routes.sh — گرم‌کردن خودکار مسیرهای سنگین
# ============================================================
# هدف: اولین بازدید کاربر از مسیرهای پرهزینه (کامپایل اولیه)
# نباید ۱۰-۳۰ ثانیه طول بکشد. این اسکریپت در ساعات کم‌ترافیک
# مسیرها را «پیش‌گرم» می‌کند تا کش کامپایل/پاسخ گرم بماند.
#
# اجرای دستی:  bash scripts/warmup-routes.sh
# اجرای زمان‌بندی‌شده (crontab پروداکشن — هر ۳۰ دقیقه، شب‌ها هر ۱۰ دقیقه):
#   */30 * * * * cd /var/www/ren && bash scripts/warmup-routes.sh >> /var/log/warmup.log 2>&1
#
# مسیرها: پرترافیک‌ترین صفحات عمومی + مسیرهای سنگین پنل
# ============================================================
set -uo pipefail

BASE="${BASE_URL:-http://localhost:3000}"
TS() { date '+%Y-%m-%d %H:%M:%S'; }

# مسیرهای عمومی پرمصرف
PUBLIC_ROUTES=(
  "/"
  "/blog"
  "/pricing"
  "/features"
  "/compare-plans"
  "/partners"
  "/partners/agency"
  "/industries"
  "/cities"
  "/case-studies"
  "/glossary"
)

# مسیرهای سنگین اپ (لاگین لازم دارد → فقط کامپایل گرم می‌کنیم؛
# ۳۰۱/۳۰۲/۴۰۱ هم کامپایل ماژول را گرم می‌کند)
HEAVY_ROUTES=(
  "/app"
  "/auth"
  "/portal"
)

# APIهای سبک برای گرم‌ماندن runtime
API_ROUTES=(
  "/api/health"
)

ALL_ROUTES=("${PUBLIC_ROUTES[@]}" "${HEAVY_ROUTES[@]}" "${API_ROUTES[@]}")

echo "[$(TS)] گرم‌کردن ${#ALL_ROUTES[@]} مسیر روی ${BASE}"
FAIL=0
for route in "${ALL_ROUTES[@]}"; do
  START=$(date +%s%N)
  CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 120 "${BASE}${route}" 2>/dev/null || true)
  END=$(date +%s%N)
  MS=$(( (END - START) / 1000000 ))
  CODE="${CODE:-000}"
  if [[ "$CODE" == "000" || "$CODE" == "" ]]; then
    echo "  ❌ ${route} — بدون پاسخ (timeout)"
    FAIL=$((FAIL + 1))
  else
    # ۲xx/۳xx/۴۰۱ = سرور جواب داد (کامپایل گرم شد)
    echo "  ✅ ${route} — HTTP ${CODE} در ${MS}ms"
  fi
done
echo "[$(TS)] پایان — ناموفق: ${FAIL}"

# نمونهٔ وبلاگ‌ها هم گرم شود (۵ آخرین API می‌دهد)
if command -v curl >/dev/null 2>&1; then
  SAMPLE=$(curl -s --max-time 30 "${BASE}/api/blog/list?limit=5" 2>/dev/null || echo "")
  if [[ -n "$SAMPLE" && "$SAMPLE" == *'"slug"'* ]]; then
    echo "[$(TS)] گرم‌کردن ۵ مقالهٔ اخیر…"
    echo "$SAMPLE" | grep -o '"slug":"[^"]*"' | head -5 | cut -d'"' -f4 | while read -r slug; do
      [[ -z "$slug" ]] && continue
      CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 120 "${BASE}/blog/${slug}" || echo "000")
      echo "  ✅ /blog/${slug} — HTTP ${CODE}"
    done
  fi
fi
exit 0

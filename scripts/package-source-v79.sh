#!/bin/bash
# رنتال v79 — بستهٔ کامل سورس (۲۰ دسامبر — دور پایداری و دانلودر)
# تفاوت با v78 — همهٔ اصلاحات این دور:
#  • CRITICAL: کامپوننت مفقود lead-form (۱۰ صفحهٔ سرویس فارسی/انگلیسی) بازنویسی
#    و ساخته شد — app/services/lead-form.tsx + app/en/services/lead-form.tsx؛
#    ایمپورت‌های ۸ صفحهٔ زیرپوشه به ../lead-form اصلاح شد (ریشهٔ ۵۰۰های سرویس‌ها)
#  • CRITICAL: components/landing-v5/newsletter-form.tsx بازیابی شد (ریشهٔ ۵00
#    کل لندینگ پس از حذف تصادفی)
#  • FIX(dep): heic2any نصب شد (خطای Module not found در lib/heic-convert.ts)
#  • STABILITY(v79-heal): سوپروایزر — تایمرِ چسبانِ خود-درمانگری (۴۰۴/۵00/تایم‌اوت
#    انباشته می‌شوند؛ فقط ۲۰۰ ریست می‌کند) → پایان «سایت تا ری‌استارت دستی مرده»
#  • STABILITY(v79-app-warm): گرم‌کردن بیکارِ /app با گارد رم + ری‌استارت
#    همگرا → ورود به پنل از کش دیسک، میلی‌ثانیه‌ای
#  • DOWNLOAD(DL-stability): دانلودر سورس — ۶ تلاش با backoff بلند (۲-۴۵s)
#    + ۶ راند ادامهٔ خودکار با شمارش معکوس (پوشش ~۱۲ دقیقه قطعی) →
#    «failed to download file» وسط کار رفع شد
#  • SCHEMA: BlogSlugRedirect + SiteMeta به نسخهٔ PostgreSQL هم افزوده شد
#  • ADMIN: رمز سوپرادمین بازنشانی و راستی‌آزمایی شد: superadmin / Rental@1404
set -euo pipefail
cd /home/z/my-project
OUT="download/rentalos-v79-complete-source.zip"
rm -f "$OUT"

# چک‌پوینت تمیز از دیتابیس (کپی امن — بدون -shm/-wal نیمه‌نوشته)
cp -f db/custom.db db/custom-checkpoint.db 2>/dev/null || true
echo "DB checkpoint created"

zip -r -q "$OUT" . \
  -x "node_modules/*" \
  -x ".next/*" \
  -x ".turbo/*" \
  -x "*.log" \
  -x "download/*" \
  -x "upload/*" \
  -x "public/source/*" \
  -x "backups/*" \
  -x "public/uploads/*" \
  -x "private-uploads/*" \
  -x ".git/*" \
  -x "tool-results/*" \
  -x "agent-ctx/*" \
  -x "examples/*" \
  -x "offline-app/*" \
  -x ".DS_Store" \
  -x ".source-dev-key" \
  -x "*.zip" \
  -x "db/custom.db" \
  -x "db/custom.db-shm" \
  -x "db/custom.db-wal" \
  -x "db/custom-checkpoint.db" \
  -x "db/corrupt-backup-*" \
  -x "db/corrupt-backup-*/*" \
  -x "scripts/tmp/*" \
  -x ".tmp-work/*" \
  -x ".tmp-*" \
  -x ".tmpq/*" \
  -x ".agent-test/*" \
  -x ".rag-research/*" \
  -x ".blog-tmp/*" \
  -x "tests/*" \
  -x "mini-services/*/node_modules/*" \
  -x "mini-services/*/bun.lock" \
  -x "scripts-tmp/*" \
  -x "*.pid" \
  -x ".source-sha256" \
  -x "*.webm" \
  -x "*.mp4" \
  -x "*.apk" \
  -x "dist-*/**" \
  -x "app/build/*" \
  -x ".gradle/*" \
  -x "public/downloads/*" \
  -x "scripts/_agent-task-*.md" \
  -x "scripts/_count-cities.ts" \
  -x "scripts/_list-cities.ts" \
  -x "scripts/_list-slugs.ts" \
  -x "scripts/validate-batches.js" \
  -x "mint.mjs" \
  -x "mint2.mjs" \
  -x "mint-sa.mjs.ts" \
  -x ".zscripts/*" \
  -x "docs/agent*" \
  -x "supervisor.log.*" \
  -x "tsconfig.w1a-*.json" \
  -x "tsconfig.v4check.json" \
  -x "tsconfig.task8-*.json" \
  -x "tsconfig.rental-scope.json" \
  -x "skills/*" \
  -x "check-*-tmp.cjs" \
  -x "tsconfig.tsbuildinfo"

# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v79-complete-source.zip"
tmp = "download/rentalos-v79-tmp.zip"
with zipfile.ZipFile(src, 'r') as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "custom-checkpoint.db":
            item.filename = "db/custom.db"
        zout.writestr(item, data)
os.replace(tmp, src)
print("DB included as db/custom.db inside zip")
PYEOF
rm -f db/custom-checkpoint.db
echo "ZIP_DONE"
ls -la "$OUT"

# نسخهٔ پوشهٔ upload — درخواست صریح مالک (هر دو پوشه)
cp -f "$OUT" "upload/rentalos-v79-complete-source.zip"
echo "UPLOAD_DONE"
ls -la "upload/rentalos-v79-complete-source.zip"

# SHA-256 برای گزارش
sha256sum "$OUT" | tee "download/rentalos-v79-complete-source.zip.sha256"

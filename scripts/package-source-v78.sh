#!/bin/bash
# رنتال v78 — بستهٔ کامل سورس (۲۰ دسامبر — دور «۶۰ پیلار + ویدیو/اینفوگرافیک + OG-فیکس»)
# تغییرات v78 نسبت به v77:
#  • PILLAR(P0): ۶۰ مقالهٔ پیلار ۵۰۰۰+ کلمه — ۵۲ مقالهٔ برتر با ضمیمهٔ تخصصی
#    تجهیزمحور (جدول تصمیم ۶۰ثانیه‌ای، چک‌لیست بازرسی ۸بندی، حساب ودیعه با
#    فرمول، تقویم فصلی، ۶ پرسش متخصصانه، ۵ اشتباه پرهزینه، طرح ۳۰روزه،
#    سناریوی بحران، داشبورد KPI) غنی‌سازی شد — کل: ۶۰ مقاله ≥۵۰۰۰ کلمه
#    (تگ pillar-v78 + اسکریپت بازتولیدپذیر scripts/pillar-enrich-v78.ts)
#  • MONEY-PAGE(P0): بخش «ویدیو + اینفوگرافیک مسیر پول» در /pricing — پلیر
#    بومی (hero_demo_video_url از پنل) + اینفوگرافیک ۵مرحله‌ای چرخهٔ درآمد
#    با نوار مقایسهٔ اکسل/رنتال + VideoObject schema
#  • OG-FIX(P0): باگ ReferenceError در generateMetadata لندینگ — «db» سطح
#    ماژول import نشده بود و متای SiteMeta ادمین هرگز روی / اعمال نمی‌شد؛
#    حالا import داینامیک + تست سرتاسری (تغییر متا در پنل → اعمال روی صفحه)
#  • SCHEMA(P1): Review schema همهٔ نظراتِ نمایش‌داده‌شده در کاروسل (قبلاً ۸ از ۳۰)
#  • ADMIN: رمز سوپرادمین: superadmin / Rental@1404
cd /home/z/my-project
OUT="download/rentalos-v78-complete-source.zip"
rm -f "$OUT"

python3 - << 'PYEOF'
import sqlite3, shutil
try:
    con = sqlite3.connect('db/custom.db')
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    con.backup(sqlite3.connect('db/custom-checkpoint.db'))
    con.close()
    print("DB checkpoint created")
except Exception as e:
    shutil.copyfile('db/custom.db', 'db/custom-checkpoint.db')
    print("DB raw copy fallback:", e)
PYEOF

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
  -x "tests/*" \
  -x "mini-services/*/node_modules/*" \
  -x "mini-services/*/bun.lock" \
  -x "scripts-tmp/*" \
  -x "*.pid" \
  -x ".source-sha256" \
  -x "*.webm" \
  -x "*.mp4" \
  -x "dist-*/**" \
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
  -x "skills/*"

zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v78-complete-source.zip"
tmp = "download/rentalos-v78-tmp.zip"
with zipfile.ZipFile(src, 'r') as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "custom-checkpoint.db":
            item.filename = "db/custom.db"
        zout.writestr(item, data)
os.replace(tmp, src)
print("DB included as db/custom.db")
PYEOF
rm -f db/custom-checkpoint.db
echo "ZIP_DONE"
ls -la "$OUT"

mkdir -p upload
cp -f "$OUT" upload/rentalos-v78-complete-source.zip
echo "UPLOAD_COPY_DONE"

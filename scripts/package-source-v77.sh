#!/bin/bash
# رنتال v77 — بستهٔ کامل سورس (۲۰ دسامبر — دور «بلاگ در پنل + مدیریت سایت + تم‌های جدید»)
# تغییرات v77 نسبت به v76:
#  • BLOG-MANAGER(P0): ماژول «مدیریت وبلاگ سایت» مستقیماً در پنل کاربر —
#    جدول ۹۴۲ مقاله با صفحه‌بندی سرور (۲۵تایی)، جستجوی زنده، فیلتر وضعیت/دسته،
#    مرتب‌سازی، عملیات گروهی (انتشار/لغو/آرشیو/حذف تا ۵۰۰تایی)، ویرایشگر کامل
#    (محتوا + تمام فیلدهای سئو: متا/OG/canonical/کلمه کلیدی + پیش‌نمایش لینک)
#  • SITE-MANAGER(P0): ماژول «مدیریت سایت و سئو» در پنل کاربر — تغییر
#    پس‌زمینهٔ هیرو (تصویر/ویدیو/اسلایدر تصویر/اسلایدر ویدیو با پیش‌نمایش زنده)
#    + ویرایش پیش‌نمایش لینک (OG) با شبیه‌ساز واتساپ/تلگرام + متای گوگل
#  • API(P0): /api/blog/admin (list+create+[id]+bulk با احراز هویت کاربر) +
#    /api/site/hero-media + /api/site/seo
#  • HERO(P0): سه تصویر پس‌زمینهٔ حرفه‌ای (webp بهینه) + فعال‌سازی اسلایدر هیرو
#  • THEMES(P1): ۶ تم پریمیوم جدید ۲۰۲۵-۲۰۲۶ — شفق قطبی، طلای سیاه، مرجان
#    غروب، نعنای یخی، شراب سرخ، کویر شنی (هر کدام ۴۱ متغیر در روشن/تاریک)
#  • FIX(P0): باگ ReferenceError: Newspaper در nav-icons.ts (import جاافتاده)
#  • FIX(P0): خرابی فیزیکی دیتابیس SQLite ریشه‌یابی و بازیابی نهایی شد —
#    ۹۴۲ مقاله + انتشار کامل صف با تاریخ‌گذاری طبیعی
#  • ADMIN: رمز سوپرادمین: superadmin / Rental@1404
cd /home/z/my-project
OUT="download/rentalos-v77-complete-source.zip"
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
src = "download/rentalos-v77-complete-source.zip"
tmp = "download/rentalos-v77-tmp.zip"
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
cp -f "$OUT" upload/rentalos-v77-complete-source.zip
echo "UPLOAD_COPY_DONE"
ls -la upload/rentalos-v77-complete-source.zip

cp -f "$OUT" download/rental-source-latest.zip
python3 - << 'PYEOF'
import hashlib, json, os
f = "download/rental-source-latest.zip"
h = hashlib.sha256(open(f, "rb").read()).hexdigest()
meta = {"file": os.path.basename(f), "size": os.path.getsize(f), "mtimeMs": int(os.path.getmtime(f) * 1000), "sha256": h}
open("download/.source-sha256", "w").write(json.dumps(meta))
if os.path.exists("download/.source-manifest.json"):
    os.remove("download/.source-manifest.json")
print("SHA:", h[:20])
PYEOF
echo "ALL_DONE"

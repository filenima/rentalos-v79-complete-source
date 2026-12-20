#!/bin/bash
# رنتال v76 — بستهٔ کامل سورس (۲۰ دسامبر — دور «پایداری و ریشه‌یابی»)
# تغییرات v76 نسبت به v75:
#  • FIX(P0/DB): ریشهٔ واقعی «بلاگ‌ها توی پنل ادمین نیست» پیدا و رفع شد —
#    دیتابیس SQLite به‌صورت فیزیکی خراب شده بود (malformed database schema)
#    → بازیابی سالم از بکاپ + تمام ۹۴۲ مقاله در پنل + صفحهٔ بلاگ برگشت
#  • FIX(P0/BUILD): ماژول جاافتادهٔ lib/source-download.ts (کلید مالک دانلود)
#    + مسیر /api/download-source/expire ساخته شد — ریشهٔ «failed to download
#    file» در وسط دانلود تکهٔ دوم به بعد
#  • FIX(P0/BUILD): وابستگی heic2any نصب شد — بدون آن کل مسیر /app (پنل
#    ادمین) با خطای Module not found خاموش می‌شد
#  • FIX(P0/COMP): سه فایل جاافتادهٔ لندینگ بازسازی شد (SectionHeader،
#    contact-info، lazy-landing-widgets) + lib/html-table-wrap.ts — بدون
#    آنها صفحهٔ اصلی و صفحات هاب 500 می‌دادند
#  • FIX(P0/AUTH): رمز سوپرادمین خالی بود (هش صفرکاراکتری) → ورود به پنل
#    ناممکن بود؛ هش bcrypt جدید ست شد
#  • FIX(P0/PAY): کال‌بک زرین‌پال — درخت مسیرهای خراب پس از OOM با ری‌استارت
#    تمیز درمان شد؛ هر سه مسیر /api/payments/* سالم (تست end-to-end)
#  • HERO-MEDIA(P0): سیستم کامل پس‌زمینهٔ هیرو از پنل ادمین — تصویر / ویدیو /
#    اسلایدر تصویر / اسلایدر ویدیو + شدت لایهٔ تیره + آپلود مستقیم (تب
#    «پس‌زمینهٔ هیرو» در گروه محتوا و سئو)
#  • BLOG(P0): ممیزی کامل ۹۴۲ مقاله — ۴۲ مقالهٔ حاوی برند/اصطلاحات حسابداری
#    قدیمی به بافت اجاره‌ای بازنویسی شدند (عنوان+متا+چکیده+محتوا)؛ صفر اشارهٔ
#    برند قدیمی در کل ۹۴۲ مقاله؛ ۱ مقالهٔ بی‌ارتباط unpublished
#  • AGENCY(P1): برنامهٔ نمایندگی شرکت‌های مشاور — صفحهٔ کامل + فرم +
#    API + ذخیره در DB (تست end-to-end موفق)
#  • OPS(P1): scripts/setup-swap.sh (۲GB swap پروداکشن) + scripts/
#    warmup-routes.sh (گرم‌کردن خودکار مسیرهای سنگین) — آمادهٔ اجرا
#  • ADMIN: رمز سوپرادمین: superadmin / Rental@1404
cd /home/z/my-project
OUT="download/rentalos-v76-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 download/.source-expired 2>/dev/null

# چک‌پوینت تمیز از دیتابیس (بدون -shm/-wal نیمه‌نوشته — کپی امن SQLite)
python3 - << 'PYEOF'
import sqlite3, shutil
try:
    con = sqlite3.connect('db/custom.db')
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    con.backup(sqlite3.connect('db/custom-checkpoint.db'))
    con.close()
    print("DB checkpoint created (python sqlite3 backup API)")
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

# دیتابیس با نام استاندارد (custom.db) داخل zip — از چک‌پوینت سازگار
zip -q -j "$OUT" db/custom-checkpoint.db 2>/dev/null || true
cd /home/z/my-project
python3 - << 'PYEOF'
import zipfile, os
src = "download/rentalos-v76-complete-source.zip"
tmp = "download/rentalos-v76-tmp.zip"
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
mkdir -p upload
cp -f "$OUT" upload/rentalos-v76-complete-source.zip
echo "UPLOAD_COPY_DONE"
ls -la upload/rentalos-v76-complete-source.zip

# سورسِ «همیشه‌آخر» برای دانلودر chunked — همان فایل، نام پایدار
cp -f "$OUT" download/rental-source-latest.zip
# به‌روزرسانی کش SHA-256 برای مسیر /api/download-source
python3 - << 'PYEOF'
import hashlib, json, os
f = "download/rental-source-latest.zip"
h = hashlib.sha256(open(f, "rb").read()).hexdigest()
meta = {"file": os.path.basename(f), "size": os.path.getsize(f), "mtimeMs": int(os.path.getmtime(f) * 1000), "sha256": h}
open("download/.source-sha256", "w").write(json.dumps(meta))
if os.path.exists("download/.source-manifest.json"):
    os.remove("download/.source-manifest.json")
print("SHA cache updated:", h[:16] + "…")
PYEOF
echo "ALL_DONE"

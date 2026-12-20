#!/bin/bash
# رنتال v73 — بستهٔ کامل سورس (۱۸ دسامبر — دور نهایی ۹۰ وبلاگ + پرداخت + تم)
# تفاوت با v72 — همهٔ اصلاحات این دور:
#  • BLOG(P0): ۹۰ مقالهٔ کاملاً جدید ۳۰۰۰+ کلمه‌ای (میانگین ~۳٬۶۸۰ کلمه،
#    مجموع ~۳۳۱ هزار کلمه) به‌صورت DRAFT در صف انتشار ۲-روزه درج شد
#    → جمعاً ۹۴۴ پست (۲۹۲ منتشرشده + ۶۵۲ پیش‌نویس/صف)؛ نوبت اول = فردا ۹ صبح
#    هر ۲ روز یک مقاله؛ مدیریت کامل از پنل ادمین (زمان‌بندی/توقف/ترتیب)
#  • PAYMENT(P0): ریشهٔ خطای درگاه پیدا شد — کد -۱۰ زرین‌پال یعنی
#    «محدودیت IP ترمینال»؛ پیام‌های خطا بازنویسی + ابزار تست اتصال حالا
#    IP خروجی سرور را هم نشان می‌دهد (برای whitelist در پنل زرین‌پال)
#  • THEME(P0): پالت روشن (عاجی ابریشمی + زمرد جواهری) و تاریک
#    (شبِ زمرد با درخشش محیطی aurora) بازطراحی + لایهٔ پولیش پریمیوم
#    (سایه‌های دولایه، هُوَر با اوج، پاپ‌این نرم، رینگ فوکوس درخشان)
#  • ADMIN: رمز سوپرادمین بازنشانی شد: superadmin / Rental@1404
cd /home/z/my-project
OUT="download/rentalos-v73-complete-source.zip"
rm -f "$OUT"
rm -f download/.source-sha256 download/.source-expired 2>/dev/null

# چک‌پوینت تمیز از دیتابیس (بدون -shm/-wal نیمه‌نوشته — کپی امن SQLite)
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 db/custom.db ".backup db/custom-checkpoint.db" && echo "DB checkpoint created"
else
  cp -f db/custom.db db/custom-checkpoint.db 2>/dev/null && echo "DB raw copy (no sqlite3 cli)"
fi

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
src = "download/rentalos-v73-complete-source.zip"
tmp = "download/rentalos-v73-tmp.zip"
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
cp -f "$OUT" upload/rentalos-v73-complete-source.zip
echo "UPLOAD_COPY_DONE"
ls -la upload/rentalos-v73-complete-source.zip

# به‌روزرسانی کش SHA-256 برای مسیر /api/download-source
python3 - << 'PYEOF'
import hashlib, json, os, time
f = "download/rentalos-v73-complete-source.zip"
h = hashlib.sha256(open(f, "rb").read()).hexdigest()
meta = {"file": os.path.basename(f), "size": os.path.getsize(f), "mtimeMs": int(os.path.getmtime(f) * 1000), "sha256": h}
open("download/.source-sha256", "w").write(json.dumps(meta))
print("SHA cache updated:", h[:16] + "…")
PYEOF
echo "ALL_DONE"

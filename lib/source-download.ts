import { db } from "@/lib/db";

/* ============================================================
 * lib/source-download.ts (v76) — ماژول جاافتادهٔ کلید مالک دانلود سورس
 * ============================================================
 * FIX(DL-404 — ریشهٔ «failed to download file» در وسط دانلود):
 * lib/source-zip.ts برای احراز هویتِ کلید مالک dynamic-import می‌کرد:
 *   const { effectiveOwnerKey } = await import("@/lib/source-download");
 * اما این ماژول هرگز ساخته نشده بود → هر درخواست chunk با کلید مالک
 * (مسیر کاربرِ بدون لاگین سوپرادمین) با استثنای ModuleNotFound رد می‌شد
 * و دانلودِ تکه‌به‌تکه وسط راه می‌شکست.
 *
 * کلید مالک:
 *  • در SystemSettings با کلید "source_download_owner_key" ذخیره می‌شود
 *  • اگر تنظیم نشده باشد، یک‌بار خودکار تولید و ذخیره می‌شود (پایدار)
 *  • سوپرادمین می‌تواند از پنل آن را ببیند/عوض کند (rotate)
 *  • کاربر با ?key=<کلید> یا فیلد «کلید دسترسی» در صفحهٔ دانلود واردش می‌کند
 * ============================================================ */

const OWNER_KEY_SETTING = "source_download_owner_key";

/** تولید کلید امن — الگوی خوانا: src-<24 hex> */
function generateOwnerKey(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `src-${hex}`;
}

/**
 * کلید مؤثر مالک — از SystemSettings؛ در نبودِ کلید، یک‌بار تولید و
 * ذخیره می‌شود تا در سراسر عمرِ استقرار پایدار بماند.
 */
export async function effectiveOwnerKey(): Promise<string> {
  try {
    const row = await db.systemSettings.findUnique({
      where: { key: OWNER_KEY_SETTING },
      select: { value: true },
    });
    const existing = (row?.value || "").trim();
    if (existing) return existing;

    // تولید اولیه — فقط یک‌بار (race-safe با upsert)
    const fresh = generateOwnerKey();
    await db.systemSettings.upsert({
      where: { key: OWNER_KEY_SETTING },
      update: {},
      create: { key: OWNER_KEY_SETTING, value: fresh },
    });
    return fresh;
  } catch {
    // خطای DB (مثلاً در بوت اولیه) — کلید جلسه‌ای بهتر از بلاک‌کردن کامل
    return "";
  }
}

/** چرخش/تنظیم کلید مالک (سوپرادمین) — کلید قبلی فوراً بی‌اعتبار می‌شود */
export async function rotateOwnerKey(): Promise<string> {
  const fresh = generateOwnerKey();
  await db.systemSettings.upsert({
    where: { key: OWNER_KEY_SETTING },
    update: { value: fresh },
    create: { key: OWNER_KEY_SETTING, value: fresh },
  });
  return fresh;
}

/** آیا کلید داده‌شده با کلید مؤثر مطابق است؟ */
export async function isValidOwnerKey(key: string | null | undefined): Promise<boolean> {
  if (!key) return false;
  const expected = await effectiveOwnerKey();
  return Boolean(expected && key === expected);
}

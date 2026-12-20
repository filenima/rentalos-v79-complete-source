// ============================================================
// lib/brand-logo.ts — منبع واحد فاوآیکون/لوگوی برند (Task 5 / سئو برندینگ)
// ============================================================
// icon.tsx و apple-icon.tsx هر دو از همین ماژول استفاده می‌کنند.
//  ۱) اگر سوپرادمین لوگو آپلود کرده باشد (branding_logo_url → /uploads/...)
//     → بایت‌های خام همان فایل با Content-Type واقعی پاس می‌شود؛
//  ۲) در نبود لوگو → null برمی‌گردد تا فراخواننده fallback نشان پیش‌فرض را بسازد.
//
// امنیت: فقط مسیر نسبی امن /uploads/<name> پذیرفته می‌شود (بدون ../، بدون
// URL خارجی) — همان regexی که lib/seo.ts برای getSiteLogoUrl استفاده می‌کند.
// ============================================================

import { getBrandingSettings } from "@/lib/system-settings";
import { readFile } from "fs/promises";
import path from "path";

/** regex مسیر امن لوگوی آپلودشده — هم‌ارز lib/seo.ts */
const SAFE_LOGO_PATH = /^\/uploads\/([A-Za-z0-9._-]+)$/;

/** MIME از روی پسوند فایل (برای پاس خام بایت‌ها) */
function mimeFromFilename(name: string): string {
  const ext = name.toLowerCase().split(".").pop() || "";
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    case "ico":
      return "image/x-icon";
    default:
      return "image/png";
  }
}

/**
 * پاس خام لوگوی آپلودشدهٔ برند (اگر وجود داشته باشد).
 * خروجی: Response | null — null یعنی «لوگویی نیست، fallback بساز».
 *
 * کش مرورگر ۵ دقیقه (همان سیاست icon.tsx) + stale-while-revalidate تا
 * لوگوی جدید بعد از آپلود حداکثر تا ۵ دقیقه بعد همه‌جا دیده شود.
 */
export async function brandLogoImageResponse(): Promise<Response | null> {
  try {
    const { logoUrl } = await getBrandingSettings();
    if (!logoUrl) return null;

    const match = SAFE_LOGO_PATH.exec(logoUrl);
    if (!match) return null;

    const fileName = match[1];
    // public/uploads/<file> — همان جایی که /api/upload فایل‌ها را می‌نویسد
    const filePath = path.join(process.cwd(), "public", "uploads", fileName);

    const bytes = await readFile(filePath);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": mimeFromFilename(fileName),
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      },
    });
  } catch {
    // هر خطا (نبود DB، نبود فایل و...) → fallback فراخواننده
    return null;
  }
}

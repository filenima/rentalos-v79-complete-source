import { NextRequest, NextResponse } from "next/server";
import { ensureSourceZip, isSourceAuthorized, isSourceExpired } from "@/lib/source-zip";

/* ============================================================
 * GET /api/download-source/manifest — مانیفست عمومی بستهٔ سورس (DL-1)
 * ============================================================
 *  • { fileName, size, sha256(کل فایل), chunkSize: 2MB, chunkCount,
 *     generatedAt, refreshing, expired }
 *  • کلاینت با همین مانیفست «ادامهٔ دقیق» را انجام می‌دهد: sha256 محلیِ
 *    جلسهٔ قبل با مانیفست مقایسه می‌شود؛ اگر سرور فایل جدیدی دارد،
 *    تکه‌های قدیمی دور ریخته و از نو شروع می‌شود.
 *  • ?refresh=1 (سوپرادمین/کلید مالک) → بازتولید اجباری و هم‌زمان.
 * ============================================================ */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_SOURCE_DOWNLOAD !== "1") {
      return NextResponse.json(
        { available: false, error: "این قابلیت در محیط production غیرفعال است" },
        { status: 404 }
      );
    }

    const refresh = req.nextUrl.searchParams.get("refresh") === "1";
    if (refresh && !(await isSourceAuthorized(req))) {
      return NextResponse.json(
        { success: false, error: "بازتولید اجباری فقط برای مالک/سوپرادمین ممکن است" },
        { status: 403 }
      );
    }

    const { manifest, refreshing } = await ensureSourceZip({ force: refresh });

    if (!manifest) {
      return NextResponse.json(
        { available: false, expired: false, error: "بستهٔ سورس یافت نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      available: true,
      expired: await isSourceExpired(),
      fileName: manifest.fileName,
      size: manifest.size,
      sha256: manifest.sha256,
      chunkSize: manifest.chunkSize,
      chunkCount: manifest.chunkCount,
      generatedAt: manifest.generatedAt,
      /** true = سورس تغییر کرده و نسخهٔ تازه در پس‌زمینه ساخته می‌شود؛
       *  تا آماده شود همین مانیفست/فایل معتبر است (sha256 ثابت می‌ماند). */
      refreshing,
      ...(process.env.NODE_ENV !== "production" ? { devMode: true } : {}),
    });
  } catch (error) {
    console.error("Manifest error:", error);
    return NextResponse.json({ available: false, error: "خطا در دریافت مانیفست" }, { status: 500 });
  }
}

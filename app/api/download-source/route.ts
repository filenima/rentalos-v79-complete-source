import { NextRequest, NextResponse } from "next/server";
import { stat } from "fs/promises";
import { createReadStream } from "fs";
import { Readable } from "stream";
import {
  CHUNK_SIZE,
  ensureSourceZip,
  isSourceAuthorized,
  isSourceExpired,
  resolveSourceZip,
} from "@/lib/source-zip";

/* ============================================================
 * /api/download-source — سرو فایل سورس (v74 / DL-1)
 * ============================================================
 *  • Accept-Ranges: bytes + 206 Partial Content (دانلود تکه‌تکه ۲MB
 *    بدون بافر کل فایل در RAM)
 *  • فایل پایدار: download/rental-source-latest.zip — یک‌بار تولید و
 *    کش روی دیسک (lib/source-zip.ts)؛ بازتولید فقط پس‌زمینه/روی refresh
 *  • ?meta=1 → متادیتای عمومی (سازگار با قدیم + chunkCount/generatedAt)
 *  • ?refresh=1 (سوپرادمین/کلید مالک) → بازتولید اجباری و هم‌زمان
 *  • ?part=N → تکهٔ دستی برای IDM / اسمبل دستی
 *  • انقضا: مارکر download/.source-expired یا env SOURCE_DOWNLOAD_EXPIRED=1
 *  • انقضا/احیاء: POST /api/download-source/expire
 * ============================================================ */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* ---------------- GET: متادیتا یا خود فایل (با Range) ---------------- */
export async function GET(req: NextRequest) {
  try {
    // محافظت production (قبل از متادیتا — دکمهٔ هرگز-کار-نکرده نشان نده)
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_SOURCE_DOWNLOAD !== "1") {
      return NextResponse.json(
        { available: false, error: "این قابلیت در محیط production غیرفعال است" },
        { status: 404 }
      );
    }

    // refresh=1 (ادمین) → بازتولید اجباری؛ احراز قبل از کار سنگین
    const refresh = req.nextUrl.searchParams.get("refresh") === "1";
    if (refresh && !(await isSourceAuthorized(req))) {
      return NextResponse.json(
        { success: false, error: "بازتولید اجباری فقط برای مالک/سوپرادمین ممکن است" },
        { status: 403 }
      );
    }

    // تضمین وجود زیپ + مانیفست (سبک؛ بازتولید فقط پس‌زمینه مگر refresh)
    const { manifest } = await ensureSourceZip({ force: refresh });

    // متادیتا — عمومی (برای نمایش وضعیت/حجم/مانیفست در صفحهٔ دانلود)
    if (req.nextUrl.searchParams.get("meta") === "1") {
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
        ...(process.env.NODE_ENV !== "production" ? { devMode: true } : {}),
      });
    }

    if (await isSourceExpired()) {
      return NextResponse.json(
        { success: false, error: "دانلود سورس منقضی شده است", expired: true },
        { status: 410 }
      );
    }

    if (!(await isSourceAuthorized(req))) {
      return NextResponse.json(
        { success: false, error: "دسترسی مجاز نیست — با کلید یا حساب کاربری وارد شوید" },
        { status: 403 }
      );
    }

    const resolved = await resolveSourceZip();
    if (!resolved) {
      return NextResponse.json({ error: "فایل ZIP یافت نشد. لطفاً دوباره تلاش کنید." }, { status: 404 });
    }

    const st = await stat(resolved.file);
    const total = st.size;

    // تکهٔ دستی partNN — برای دانلودرهای خارجی (IDM) و اسمبل دستی
    // ?part=3 → بایت‌های [3*2MB, 4*2MB) با نام فایل part04
    const partParam = req.nextUrl.searchParams.get("part");
    if (partParam !== null) {
      const part = Number(partParam);
      const partCount = Math.ceil(total / CHUNK_SIZE);
      if (!Number.isInteger(part) || part < 0 || part >= partCount) {
        return NextResponse.json(
          { success: false, error: `شمارهٔ تکه باید بین ۰ تا ${partCount - 1} باشد` },
          { status: 400 }
        );
      }
      const start = part * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, total) - 1;
      const stream = createReadStream(resolved.file, { start, end });
      return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="part${String(part + 1).padStart(2, "0")}"`,
          "Content-Length": String(end - start + 1),
          "Cache-Control": "no-store",
        },
      });
    }

    // پشتیبانی Range — دانلود تکه‌ای ۲MB بدون بار RAM
    const range = req.headers.get("range");
    if (range) {
      const m = range.match(/bytes=(\d*)-(\d*)/);
      if (m) {
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (Number.isNaN(start) || start > end || start >= total) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${total}`, "Accept-Ranges": "bytes" },
          });
        }
        const stream = createReadStream(resolved.file, { start, end });
        return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
          status: 206,
          headers: {
            "Content-Type": "application/zip",
            "Content-Length": String(end - start + 1),
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-store",
          },
        });
      }
    }

    // پاسخ کامل — استریم (بدون readFile کل فایل)
    const stream = createReadStream(resolved.file);
    return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${resolved.versionLabel}"`,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json({ error: "خطا در دانلود فایل" }, { status: 500 });
  }
}

/* ---------------- POST — مستندات ----------------
 * برای انقضا از POST /api/download-source/expire استفاده کنید.
 */
export async function POST() {
  return NextResponse.json(
    { success: false, error: "برای انقضا از POST /api/download-source/expire استفاده کنید" },
    { status: 405 }
  );
}

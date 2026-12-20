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
 * GET /api/download-source/chunk?index=N — تکهٔ N (۲MB) از بستهٔ سورس (DL-1)
 * ============================================================
 *  • بدون Range → 200 + دقیقاً بایت‌های [N*2MB, min((N+1)*2MB, total))
 *  • با Range → 206 نسبی به «خود تکه» (Content-Range: bytes s-e/chunkLen)
 *    → ادامهٔ یک تکهٔ نیمه‌دریافت‌شده هم ممکن است
 *  • index نامعتبر/خارج از محدوده → 404 JSON
 *  • هدرهای کمکی: X-Chunk-Index، X-Chunk-Global-Range (موقعیت در فایل
 *    کامل)، X-Total-Size
 *  • احراز/انقضا: مثل مسیر اصلی (سوپرادمین یا کلید مالک)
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

    await ensureSourceZip();
    const resolved = await resolveSourceZip();
    if (!resolved) {
      return NextResponse.json({ success: false, error: "فایل ZIP یافت نشد" }, { status: 404 });
    }

    const total = (await stat(resolved.file)).size;
    const chunkCount = Math.ceil(total / CHUNK_SIZE);

    const raw = req.nextUrl.searchParams.get("index");
    const index = Number(raw);
    if (raw === null || raw === "" || !Number.isInteger(index) || index < 0 || index >= chunkCount) {
      return NextResponse.json(
        {
          success: false,
          error: `شمارهٔ تکه نامعتبر است — باید عددی بین ۰ تا ${chunkCount - 1} باشد`,
          chunkCount,
        },
        { status: 404 }
      );
    }

    const cStart = index * CHUNK_SIZE;
    const cEnd = Math.min(cStart + CHUNK_SIZE, total) - 1;
    const cLen = cEnd - cStart + 1;
    const baseHeaders: Record<string, string> = {
      "Content-Type": "application/octet-stream",
      "Accept-Ranges": "bytes",
      "X-Chunk-Index": String(index),
      "X-Total-Size": String(total),
      "Cache-Control": "no-store",
    };

    // Range «داخل همین تکه» → 206 نسبی به خود تکه
    const range = req.headers.get("range");
    if (range) {
      const m = range.match(/bytes=(\d*)-(\d*)/);
      if (m) {
        const s = m[1] ? Number(m[1]) : 0;
        const e = m[2] !== "" ? Math.min(Number(m[2]), cLen - 1) : cLen - 1;
        if (Number.isNaN(s) || s > e || s >= cLen) {
          return new NextResponse(null, {
            status: 416,
            headers: { ...baseHeaders, "Content-Range": `bytes */${cLen}` },
          });
        }
        const stream = createReadStream(resolved.file, { start: cStart + s, end: cStart + e });
        return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Length": String(e - s + 1),
            "Content-Range": `bytes ${s}-${e}/${cLen}`,
            "X-Chunk-Global-Range": `bytes ${cStart + s}-${cStart + e}/${total}`,
          },
        });
      }
    }

    // پاسخ کامل تکه
    const stream = createReadStream(resolved.file, { start: cStart, end: cEnd });
    return new NextResponse(Readable.toWeb(stream) as unknown as ReadableStream, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(cLen),
        "X-Chunk-Global-Range": `bytes ${cStart}-${cEnd}/${total}`,
      },
    });
  } catch (error) {
    console.error("Chunk error:", error);
    return NextResponse.json({ success: false, error: "خطا در سرو تکهٔ دانلود" }, { status: 500 });
  }
}

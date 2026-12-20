import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink } from "fs/promises";
import path from "path";
import { dlDir } from "@/lib/source-zip";
import { isValidOwnerKey } from "@/lib/source-download";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* ============================================================
 * POST /api/download-source/expire — انقضای دسترسی دانلود سورس (DL-2)
 * ============================================================
 *  • سوپرادمین (Bearer) یا کلید مالک (?key=) مجاز است
 *  • undo=1 → برداشتن انقضا (فعال‌سازی مجدد)
 *  • مکانیزم: فایل نشانگر .source-expired در دایرکتوری بسته‌ها —
 *    isSourceExpired() در همهٔ مسیرهای دانلود آن را می‌خواند
 * ============================================================ */

async function isAuthorized(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const { verifyToken } = await import("@/lib/platform-auth");
      const payload = verifyToken(authHeader.substring(7));
      if (payload?.type === "superadmin") return true;
    } catch {
      /* fallthrough به کلید مالک */
    }
  }
  const key = req.nextUrl.searchParams.get("key");
  return isValidOwnerKey(key);
}

export async function POST(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json(
      { success: false, error: "دسترسی مجاز نیست — با کلید مالک یا حساب سوپرادمین وارد شوید" },
      { status: 403 }
    );
  }
  const undo = req.nextUrl.searchParams.get("undo") === "1";
  const marker = path.join(dlDir(), ".source-expired");
  try {
    if (undo) {
      await unlink(marker).catch(() => undefined);
      return NextResponse.json({
        success: true,
        message: "دانلود سورس دوباره فعال شد",
      });
    }
    await writeFile(marker, new Date().toISOString(), "utf-8");
    return NextResponse.json({
      success: true,
      message: "دانلود سورس منقضی شد — لینک‌های قبلی دیگر کار نمی‌کنند",
    });
  } catch (e) {
    console.error("[download-source/expire]", e);
    return NextResponse.json(
      { success: false, error: "خطا در اعمال انقضا" },
      { status: 500 }
    );
  }
}

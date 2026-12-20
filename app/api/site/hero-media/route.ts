import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { getHeroMedia, saveHeroMedia, type HeroMediaConfig } from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/site/hero-media — پیکربندی پس‌زمینهٔ هیرو (مدیریت سایت از پنل کاربر)
 */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  try {
    const cfg = await getHeroMedia();
    return NextResponse.json({ success: true, data: cfg });
  } catch (e) {
    console.error("[/api/site/hero-media] GET error:", e);
    return NextResponse.json({ success: false, error: "خطای خواندن تنظیمات هیرو" }, { status: 500 });
  }
}

/**
 * POST /api/site/hero-media — ذخیرهٔ پیکربندی هیرو
 * body: { mode, items: [{url, posterUrl?, alt?}], overlayOpacity, intervalSec, transitionSec, muted, loop }
 */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  try {
    const body = (await req.json().catch(() => ({}))) as Partial<HeroMediaConfig>;
    const clean = await saveHeroMedia(body);
    return NextResponse.json({ success: true, data: clean });
  } catch (e) {
    console.error("[/api/site/hero-media] POST error:", e);
    return NextResponse.json({ success: false, error: "خطای ذخیرهٔ تنظیمات هیرو" }, { status: 500 });
  }
}

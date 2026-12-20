import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyToken } from "@/lib/platform-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
 * /api/site-meta — پیش‌نمایش لینک (OG/سوشال) قابل‌ویرایش از پنل ادمین (v78)
 * ============================================================
 *  GET  ?path=/pricing       → متای یک مسیر (عمومی — برای generateMetadata)
 *  GET  (بدون path، ادمین)   → همهٔ ردیف‌ها (مدیریت)
 *  PUT  { path, title, description, ogImage, twitterCard, ... } → upsert
 *  DELETE ?id=               → حذف ردیف
 *
 *  GET با path بدون احراز (خواندن متا برای رندر صفحه)؛ بقیه فقط سوپرادمین.
 * ============================================================ */

async function requireSuperAdmin(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const payload = verifyToken(authHeader.substring(7));
  if (payload?.type !== "superadmin") return null;
  const adminId = (payload.id as string) || (payload.sub as string) || "";
  const admin = await db.superAdmin.findFirst({
    where: { id: adminId, isActive: true },
    select: { id: true, username: true },
  });
  return admin;
}

/** GET /api/site-meta?path=/ — متای یک مسیر یا همهٔ ردیف‌ها (ادمین) */
export async function GET(req: NextRequest) {
  try {
    const path = req.nextUrl.searchParams.get("path");
    if (path) {
      const meta = await db.siteMeta.findUnique({ where: { path } });
      return NextResponse.json({ success: true, meta });
    }
    const admin = await requireSuperAdmin(req);
    if (!admin) return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    const all = await db.siteMeta.findMany({ orderBy: { path: "asc" } });
    return NextResponse.json({ success: true, items: all });
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 500 });
  }
}

/** PUT — upsert متای یک مسیر (ادمین) */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin(req);
    if (!admin) return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    const body = await req.json();
    const { path, title, description, ogImage, twitterCard, siteName, locale, noindex } = body ?? {};
    if (!path || typeof path !== "string" || !path.startsWith("/")) {
      return NextResponse.json({ success: false, error: "مسیر معتبر نیست (باید با / شروع شود)" }, { status: 400 });
    }
    if (!title || !description) {
      return NextResponse.json({ success: false, error: "عنوان و توضیح الزامی است" }, { status: 400 });
    }
    const data = {
      title: String(title).slice(0, 300),
      description: String(description).slice(0, 1000),
      ogImage: ogImage ? String(ogImage) : null,
      twitterCard: twitterCard === "summary" ? "summary" : "summary_large_image",
      siteName: siteName ? String(siteName).slice(0, 100) : "رنتال",
      locale: locale ? String(locale).slice(0, 10) : "fa_IR",
      noindex: Boolean(noindex),
      updatedBy: admin.username,
    };
    const meta = await db.siteMeta.upsert({ where: { path }, update: data, create: { path, ...data } });
    return NextResponse.json({ success: true, meta });
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 500 });
  }
}

/** DELETE ?id= — حذف ردیف (ادمین) */
export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin(req);
    if (!admin) return NextResponse.json({ success: false, error: "دسترسی مجاز نیست" }, { status: 403 });
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ success: false, error: "id الزامی است" }, { status: 400 });
    await db.siteMeta.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 500 });
  }
}

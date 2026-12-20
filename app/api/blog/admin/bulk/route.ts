import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { cacheDeleteByPrefix } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/blog/admin/bulk — عملیات گروهی روی مقالات
 * body: { action: "publish" | "unpublish" | "archive" | "delete" | "category", ids: string[], category?: string }
 */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const { action, ids, category } = body || {};

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, error: "هیچ مقاله‌ای انتخاب نشده است" },
        { status: 400 }
      );
    }
    if (ids.length > 500) {
      return NextResponse.json(
        { success: false, error: "حداکثر ۵۰۰ مقاله در هر عملیات گروهی" },
        { status: 400 }
      );
    }

    let count = 0;
    switch (action) {
      case "publish":
        count = await db.blogPost.updateMany({
          where: { id: { in: ids } },
          data: { status: "PUBLISHED", publishedAt: new Date(), scheduledPublishAt: null, updatedAt: new Date() },
        }).then((r) => r.count);
        break;
      case "unpublish":
        count = await db.blogPost.updateMany({
          where: { id: { in: ids } },
          data: { status: "DRAFT", publishedAt: null, scheduledPublishAt: null, updatedAt: new Date() },
        }).then((r) => r.count);
        break;
      case "archive":
        count = await db.blogPost.updateMany({
          where: { id: { in: ids } },
          data: { status: "ARCHIVED", updatedAt: new Date() },
        }).then((r) => r.count);
        break;
      case "category":
        if (typeof category !== "string" || !category.trim()) {
          return NextResponse.json(
            { success: false, error: "دسته‌بندی جدید مشخص نشده است" },
            { status: 400 }
          );
        }
        count = await db.blogPost.updateMany({
          where: { id: { in: ids } },
          data: { category: category.trim(), updatedAt: new Date() },
        }).then((r) => r.count);
        break;
      case "delete":
        count = await db.blogPost.deleteMany({ where: { id: { in: ids } } }).then((r) => r.count);
        break;
      default:
        return NextResponse.json(
          { success: false, error: "عملیات نامعتبر" },
          { status: 400 }
        );
    }

    cacheDeleteByPrefix("blog:");
    return NextResponse.json({ success: true, count, action });
  } catch (error) {
    console.error("[/api/blog/admin/bulk] error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در عملیات گروهی" },
      { status: 500 }
    );
  }
}

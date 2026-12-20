import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { cacheDeleteByPrefix } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** تبدیل tags ذخیره‌شده به‌صورت JSON string به آرایه برای کلاینت */
function parseTags(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw as string[];
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return raw.split(",").map((t) => t.trim()).filter(Boolean);
    }
  }
  return [];
}

/** GET /api/blog/admin/[id] — دریافت کامل یک مقاله (با محتوا) */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await params;
    const post = await db.blogPost.findUnique({ where: { id } });
    if (!post) {
      return NextResponse.json(
        { success: false, error: "مقاله یافت نشد" },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      data: { ...post, tags: parseTags(post.tags) },
    });
  } catch (error) {
    console.error("[/api/blog/admin/[id]] get error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت مقاله" },
      { status: 500 }
    );
  }
}

/** PATCH /api/blog/admin/[id] — ویرایش مقاله */
export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await db.blogPost.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "مقاله یافت نشد" },
        { status: 404 }
      );
    }

    const data: Record<string, unknown> = { updatedAt: new Date() };

    // فیلدهای متنی ساده
    const strFields = [
      "title",
      "excerpt",
      "content",
      "coverImage",
      "category",
      "metaTitle",
      "metaDescription",
      "focusKeyword",
      "ogImage",
      "canonicalUrl",
      "slug",
    ] as const;
    for (const f of strFields) {
      if (f in body) {
        const v = body[f];
        data[f] = typeof v === "string" && v.trim() !== "" ? v : f === "title" ? v : null;
      }
    }

    // slug یکتا اگر تغییر کرد
    if (typeof data.slug === "string" && data.slug !== existing.slug) {
      const dup = await db.blogPost.findUnique({ where: { slug: data.slug }, select: { id: true } });
      if (dup) {
        return NextResponse.json(
          { success: false, error: "این نامک (slug) قبلاً استفاده شده است" },
          { status: 409 }
        );
      }
    }

    // tags — در دیتابیس به‌صورت JSON string ذخیره می‌شود
    if ("tags" in body) {
      const arr = Array.isArray(body.tags)
        ? body.tags.filter((t: unknown) => typeof t === "string")
        : typeof body.tags === "string"
          ? body.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
          : [];
      data.tags = arr.length > 0 ? JSON.stringify(arr) : null;
    }

    // زمان مطالعه — بازمحاسبه خودکار اگر محتوا تغییر کرد و readingTime دستی ندادیم
    if (typeof body.readingTime === "number" && body.readingTime > 0) {
      data.readingTime = body.readingTime;
    } else if (typeof data.content === "string") {
      const words = (data.content as string).split(/\s+/).filter(Boolean).length;
      data.readingTime = Math.max(1, Math.round(words / 250));
    }

    // وضعیت انتشار
    if ("status" in body && typeof body.status === "string") {
      const newStatus = body.status;
      if (!["DRAFT", "PUBLISHED", "SCHEDULED", "ARCHIVED"].includes(newStatus)) {
        return NextResponse.json(
          { success: false, error: "وضعیت نامعتبر است" },
          { status: 400 }
        );
      }
      data.status = newStatus;
      if (newStatus === "PUBLISHED") {
        data.publishedAt = new Date();
        data.scheduledPublishAt = null;
      } else if (newStatus === "DRAFT") {
        data.publishedAt = null;
        data.scheduledPublishAt = null;
      } else if (newStatus === "SCHEDULED") {
        if (body.scheduledPublishAt) {
          data.scheduledPublishAt = new Date(body.scheduledPublishAt);
        }
      }
    }

    const post = await db.blogPost.update({ where: { id }, data });
    cacheDeleteByPrefix("blog:");
    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("[/api/blog/admin/[id]] patch error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ویرایش مقاله" },
      { status: 500 }
    );
  }
}

/** DELETE /api/blog/admin/[id] — حذف مقاله */
export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await params;
    const existing = await db.blogPost.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "مقاله یافت نشد" },
        { status: 404 }
      );
    }
    await db.blogPost.delete({ where: { id } });
    cacheDeleteByPrefix("blog:");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[/api/blog/admin/[id]] delete error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در حذف مقاله" },
      { status: 500 }
    );
  }
}

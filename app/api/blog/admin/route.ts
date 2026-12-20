import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/user-auth";
import { cacheDeleteByPrefix } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

/**
 * GET /api/blog/admin — مدیریت کامل وبلاگ از پنل کاربر (ادمین)
 * صفحه‌بندی سرور + جستجو + فیلتر وضعیت/دسته + آمار کلی
 * ?page=1&limit=25&search=&status=&category=&sort=
 */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 25));
    const search = (url.searchParams.get("search") || "").trim();
    const status = url.searchParams.get("status") || "";
    const category = url.searchParams.get("category") || "";
    const sort = url.searchParams.get("sort") || "updatedAt";

    const where: Record<string, unknown> = {};
    if (status && status !== "all") where.status = status;
    if (category && category !== "all") where.category = category;
    if (search) {
      // نرمال‌سازی ی/ك عربی ↔ فارسی
      const toPersian = (s: string) => s.replace(/ي/g, "ی").replace(/ك/g, "ک");
      const toArabic = (s: string) => s.replace(/ی/g, "ي").replace(/ک/g, "ك");
      const variants = Array.from(new Set([search, toPersian(search), toArabic(search)]));
      where.OR = variants.flatMap((v) => [
        { title: { contains: v } },
        { slug: { contains: v } },
        { excerpt: { contains: v } },
        { focusKeyword: { contains: v } },
      ]);
    }

    const orderBy: Record<string, string> =
      sort === "publishedAt"
        ? { publishedAt: "desc" }
        : sort === "title"
          ? { title: "asc" }
          : sort === "createdAt"
            ? { createdAt: "desc" }
            : { updatedAt: "desc" };

    const [posts, total, statusGroups, categoryGroups] = await Promise.all([
      db.blogPost.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          excerpt: true,
          coverImage: true,
          category: true,
          tags: true,
          status: true,
          publishedAt: true,
          readingTime: true,
          metaTitle: true,
          metaDescription: true,
          focusKeyword: true,
          ogImage: true,
          canonicalUrl: true,
          createdAt: true,
          updatedAt: true,
          scheduledPublishAt: true,
        },
      }),
      db.blogPost.count({ where }),
      db.blogPost.groupBy({ by: ["status"], _count: { _all: true } }),
      db.blogPost.groupBy({ by: ["category"], _count: { _all: true } }),
    ]);

    const stats = {
      total: statusGroups.reduce((acc, g) => acc + g._count._all, 0),
      published: statusGroups.find((g) => g.status === "PUBLISHED")?._count._all ?? 0,
      draft: statusGroups.find((g) => g.status === "DRAFT")?._count._all ?? 0,
      scheduled: statusGroups.find((g) => g.status === "SCHEDULED")?._count._all ?? 0,
      archived: statusGroups.find((g) => g.status === "ARCHIVED")?._count._all ?? 0,
    };

    return NextResponse.json({
      success: true,
      data: posts.map((p: Record<string, unknown>) => ({
        ...p,
        tags: parseTags(p.tags),
      })),
      total,
      page,
      limit,
      stats,
      categories: categoryGroups
        .map((g) => ({ name: g.category, count: g._count._all }))
        .sort((a, b) => b.count - a.count),
      hasMore: page * limit < total,
    });
  } catch (error) {
    console.error("[/api/blog/admin] list error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت لیست مقالات" },
      { status: 500 }
    );
  }
}

/** POST /api/blog/admin — ایجاد مقاله جدید */
export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      title,
      slug,
      excerpt,
      content,
      coverImage,
      category,
      tags,
      status,
      readingTime,
      metaTitle,
      metaDescription,
      focusKeyword,
      ogImage,
      canonicalUrl,
    } = body || {};

    if (!title || typeof title !== "string" || title.trim().length < 3) {
      return NextResponse.json(
        { success: false, error: "عنوان مقاله الزامی است (حداقل ۳ کاراکتر)" },
        { status: 400 }
      );
    }

    // ساخت slug خودکار از عنوان اگر داده نشد
    let finalSlug =
      typeof slug === "string" && slug.trim()
        ? slug.trim()
        : title
            .trim()
            .replace(/[\s\u200c]+/g, "-")
            .replace(/[^\p{L}\p{N}-]/gu, "")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "")
            .toLowerCase();

    // یکتاسازی slug
    const existing = await db.blogPost.findUnique({ where: { slug: finalSlug }, select: { id: true } });
    if (existing) {
      finalSlug = `${finalSlug}-${Date.now().toString(36).slice(-4)}`;
    }

    // محاسبه زمان مطالعه از محتوا (۲۵۰ کلمه در دقیقه)
    let finalReadingTime = Number(readingTime) || 0;
    if (!finalReadingTime && typeof content === "string") {
      const words = content.split(/\s+/).filter(Boolean).length;
      finalReadingTime = Math.max(1, Math.round(words / 250));
    }
    if (!finalReadingTime) finalReadingTime = 5;

    const post = await db.blogPost.create({
      data: {
        title: title.trim(),
        slug: finalSlug,
        excerpt: typeof excerpt === "string" ? excerpt : null,
        content: typeof content === "string" ? content : "",
        coverImage: typeof coverImage === "string" && coverImage ? coverImage : null,
        category: typeof category === "string" && category ? category : "مدیریت اجاره",
        tags: (() => {
          const arr = Array.isArray(tags)
            ? tags.filter((t: unknown) => typeof t === "string")
            : typeof tags === "string" && tags
              ? tags.split(",").map((t: string) => t.trim()).filter(Boolean)
              : [];
          return arr.length > 0 ? JSON.stringify(arr) : null;
        })(),
        status: status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        readingTime: finalReadingTime,
        metaTitle: typeof metaTitle === "string" && metaTitle ? metaTitle : null,
        metaDescription: typeof metaDescription === "string" && metaDescription ? metaDescription : null,
        focusKeyword: typeof focusKeyword === "string" && focusKeyword ? focusKeyword : null,
        ogImage: typeof ogImage === "string" && ogImage ? ogImage : null,
        canonicalUrl: typeof canonicalUrl === "string" && canonicalUrl ? canonicalUrl : null,
        authorId: auth.user.userId,
      },
    });

    cacheDeleteByPrefix("blog:");
    return NextResponse.json({ success: true, data: post }, { status: 201 });
  } catch (error) {
    console.error("[/api/blog/admin] create error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ایجاد مقاله" },
      { status: 500 }
    );
  }
}

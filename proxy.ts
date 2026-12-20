import { NextRequest, NextResponse } from "next/server";

/* ============================================================
 * proxy.ts (v75 — جانشین middleware.ts در Next 16، ران‌تایم Node.js)
 * ============================================================
 * بخش ۱ — گیت ۳۰۷ واقعی برای /app (FIX PERF-6/F1):
 * ریشهٔ کرش لپ‌تاپ‌های ضعیف: گیت قبلاً داخل app/app/page.tsx بود که
 * async است و به‌خاطر استریم (loading.tsx ریشه) فقط meta-refresh تزریق
 * می‌کرد، نه ۳۰۷ واقعی؛ یعنی ناشناس با ?start=demo همچنان کل گراف
 * کامپایل AppShell (~۲.۵GB RAM / ~۱۸ ثانیه) را راه می‌انداخت — روی
 * سرور ۴GB یعنی OOM-kill و روی مرورگر ضعیف یعنی فریز.
 *
 * اینجا «قبل از رندر» تصمیم گرفته می‌شود:
 *  • بدون کوکیِ علامت + ?start=trial|demo|login → 307 به /auth?start=…
 *  • بدون کوکی + بدون start → 307 به / (لندینگ سبک)
 *  • با کوکی → عبور (اعتبارسنجی واقعی توکن سمت کلاینت/مانع بعدی است)
 *
 * بخش ۲ — ریدایرکت ۳۰۸ (دائمی) اسلاگ‌های قدیمی بلاگ (RENTAL-REWRITE v75):
 * وقتی مقاله‌های حسابداری قدیمی به معادل اجاره‌ای بازنویسی می‌شوند و
 * اسلاگشان عوض می‌شود، URLهای ایندکس‌شدهٔ قبلی باید «قبل از رندر»
 * (نه meta-refresh بعد از flush) به‌صورت دائم هدایت شوند تا اعتبار
 * سئو (لینک‌ها و رتبه‌ها) کاملاً منتقل شود. نگاشت از جدول
 * BlogSlugRedirect خوانده می‌شود؛ نتیجهٔ هر اسلاگ تا ۱۰ دقیقه در حافظه
 * کش می‌شود تا هزینهٔ جست‌وجو نزدیک صفر بماند. (پروکسی Next 16 روی
 * ران‌تایم Node.js اجرا می‌شود → Prisma مجاز است.)
 * ============================================================ */

const AUTH_COOKIE_NAME = "rentalos_has_token";

/* ---- کش درون‌فرایندی ریدایرکت‌های بلاگ ---- */
declare global {
  var __blogRedirectCache: Map<string, string | null> | undefined;
}
const redirectCache: Map<string, string | null> =
  (globalThis.__blogRedirectCache ??= new Map());
const REDIRECT_CACHE_TTL_MS = 10 * 60 * 1000;
let redirectCacheAt = 0;

async function lookupBlogRedirect(slug: string): Promise<string | null> {
  const now = Date.now();
  if (now - redirectCacheAt > REDIRECT_CACHE_TTL_MS) {
    redirectCache.clear();
    redirectCacheAt = now;
  }
  if (redirectCache.has(slug)) return redirectCache.get(slug) ?? null;
  let target: string | null = null;
  try {
    const { db } = await import("@/lib/db");
    const row = await db.blogSlugRedirect.findUnique({
      where: { oldSlug: slug },
      select: { newSlug: true },
    });
    target = row?.newSlug ?? null;
  } catch {
    target = null;
  }
  redirectCache.set(slug, target);
  return target;
}

export async function proxy(req: NextRequest) {
  const { pathname, searchParams, origin } = req.nextUrl;

  // ---------- بخش ۲: ریدایرکت دائمی اسلاگ‌های قدیمی بلاگ ----------
  if (pathname.startsWith("/blog/") && !pathname.startsWith("/blog/page/")) {
    let slug = "";
    try {
      slug = decodeURIComponent(pathname.slice("/blog/".length));
    } catch {
      slug = pathname.slice("/blog/".length);
    }
    if (slug && !slug.includes("/") && slug !== "category") {
      const target = await lookupBlogRedirect(slug);
      if (target && target !== slug) {
        return NextResponse.redirect(
          new URL(`/blog/${encodeURIComponent(target)}`, origin),
          308
        );
      }
    }
  }

  // ---------- بخش ۱: گیت /app ----------
  if (pathname !== "/app") return NextResponse.next();

  const authed = req.cookies.get(AUTH_COOKIE_NAME)?.value === "1";
  if (authed) return NextResponse.next();

  const start = searchParams.get("start");
  if (start === "trial" || start === "demo" || start === "login") {
    return NextResponse.redirect(`${origin}/auth?start=${start}`, 307);
  }
  return NextResponse.redirect(`${origin}/`, 307);
}

export const config = {
  matcher: ["/app", "/blog/:slug*"],
};

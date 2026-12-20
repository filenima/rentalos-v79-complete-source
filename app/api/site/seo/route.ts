import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/user-auth";
import {
  getSeoSettings,
  saveSettings,
  SETTING_KEYS,
  type SeoSettings,
} from "@/lib/system-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/site/seo — تنظیمات سئو و پیش‌نمایش لینک (مدیریت سایت از پنل کاربر)
 */
export async function GET(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  try {
    const settings = await getSeoSettings();
    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    console.error("[/api/site/seo] GET error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت تنظیمات سئو" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/site/seo — به‌روزرسانی تنظیمات سئو و پیش‌نمایش لینک
 * body: Partial<SeoSettings>
 */
export async function PATCH(req: NextRequest) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;

  try {
    const body = (await req.json().catch(() => ({}))) as Partial<SeoSettings>;
    const updates: Array<{ key: string; value: string }> = [];

    if (typeof body.metaTitle === "string") {
      updates.push({ key: SETTING_KEYS.SEO_META_TITLE, value: body.metaTitle.trim().slice(0, 200) });
    }
    if (typeof body.metaDescription === "string") {
      updates.push({ key: SETTING_KEYS.SEO_META_DESCRIPTION, value: body.metaDescription.trim().slice(0, 500) });
    }
    if (typeof body.metaKeywords === "string") {
      updates.push({ key: SETTING_KEYS.SEO_META_KEYWORDS, value: body.metaKeywords.trim().slice(0, 500) });
    }
    if (typeof body.ogTitle === "string") {
      updates.push({ key: SETTING_KEYS.SEO_OG_TITLE, value: body.ogTitle.trim().slice(0, 200) });
    }
    if (typeof body.ogDescription === "string") {
      updates.push({ key: SETTING_KEYS.SEO_OG_DESCRIPTION, value: body.ogDescription.trim().slice(0, 500) });
    }
    if (typeof body.ogImage === "string") {
      updates.push({ key: SETTING_KEYS.SEO_OG_IMAGE, value: body.ogImage.trim().slice(0, 1000) });
    }
    if (typeof body.twitterCard === "string") {
      updates.push({ key: SETTING_KEYS.SEO_TWITTER_CARD, value: body.twitterCard });
    }
    if (body.social && typeof body.social === "object") {
      if (typeof body.social.twitter === "string") {
        updates.push({ key: SETTING_KEYS.SEO_SOCIAL_TWITTER, value: body.social.twitter.trim() });
      }
      if (typeof body.social.linkedin === "string") {
        updates.push({ key: SETTING_KEYS.SEO_SOCIAL_LINKEDIN, value: body.social.linkedin.trim() });
      }
      if (typeof body.social.instagram === "string") {
        updates.push({ key: SETTING_KEYS.SEO_SOCIAL_INSTAGRAM, value: body.social.instagram.trim() });
      }
      if (typeof body.social.telegram === "string") {
        updates.push({ key: SETTING_KEYS.SEO_SOCIAL_TELEGRAM, value: body.social.telegram.trim() });
      }
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { success: false, error: "تغییری برای اعمال نیست" },
        { status: 400 }
      );
    }

    await saveSettings(updates);

    return NextResponse.json({ success: true, message: "تنظیمات سئو ذخیره شد" });
  } catch (error) {
    console.error("[/api/site/seo] PATCH error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در ذخیره تنظیمات سئو" },
      { status: 500 }
    );
  }
}

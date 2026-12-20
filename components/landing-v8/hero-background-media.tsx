"use client";

// ============================================================
// components/landing-v8/hero-background-media.tsx (v76)
// ============================================================
// پس‌زمینهٔ رسانه‌ای هیرو — چهار حالت، همه از پنل سوپرادمین:
//  • image       → یک تصویر ثابت full-bleed
//  • video       → یک ویدیوی بی‌صدا/حلقه‌ای (autoplay مجاز چون muted)
//  • slider      → اسلایدر تصویر با کراس‌فید نرم
//  • videoSlider → اسلایدر ویدیو (هر اسلاید ویدیوی خودش)
// اصول عملکردی (سازگار با لپ‌تاپ ضعیف — «صفر لگ» بدون حذف جلوه):
//  • هیچ کتابخانهٔ انیمیشنی در کار نیست — فقط CSS transition روی
//    opacity (کامپوزیتور GPU؛ بدون reflow/repaint در هر فریم)
//  • ویدیوها preload="none" + فقط اسلایدِ فعال player دارد؛ اسلایدهای
//    غیرفعال فقط poster (یک img) نشان می‌دهند — رم/CPU کنترل‌شده
//  • prefers-reduced-motion → اسلاید خودکار خاموش؛ مدیا ثابت
//  • لایهٔ overlay تیره با شدت قابل‌تنظیم (خوانایی متن هیرو)
//  • fallback: هر خطا → هیچ (هیروی گرافیکی اصلی دست‌نخورده می‌ماند)
// ============================================================

import * as React from "react";

export interface HeroMediaItemView {
  url: string;
  posterUrl?: string;
  alt?: string;
}

export interface HeroBackgroundMediaProps {
  mode: "image" | "video" | "slider" | "videoSlider";
  items: HeroMediaItemView[];
  overlayOpacity: number;
  intervalSec?: number;
  transitionSec?: number;
  muted?: boolean;
  loop?: boolean;
}

export function HeroBackgroundMedia({
  mode,
  items,
  overlayOpacity,
  intervalSec = 6,
  transitionSec = 0.8,
  muted = true,
  loop = true,
}: HeroBackgroundMediaProps) {
  const valid = items.filter((i) => i && typeof i.url === "string" && i.url);
  const [index, setIndex] = React.useState(0);
  const [reduced, setReduced] = React.useState(false);

  // تشخیص حرکت کاهش‌یافته — احترام به تنظیم کاربر
  React.useEffect(() => {
    try {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReduced(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    } catch {
      return;
    }
  }, []);

  // اسلاید خودکار (فقط حالت‌های slider — و نه با حرکت کاهش‌یافته)
  const isSlider = mode === "slider" || mode === "videoSlider";
  React.useEffect(() => {
    if (!isSlider || reduced || valid.length < 2) return;
    const ms = Math.max(3, intervalSec) * 1000;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % valid.length);
    }, ms);
    return () => window.clearInterval(t);
  }, [isSlider, reduced, valid.length, intervalSec]);

  if (valid.length === 0) return null;

  const transitionMs = Math.round(Math.max(0.3, Math.min(2, transitionSec)) * 1000);

  return (
    <div className="absolute inset-0" aria-hidden="true">
      {/* ===== لایهٔ رسانه ===== */}
      {mode === "image" ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${valid[0].url}")` }}
        />
      ) : mode === "video" ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={valid[0].url}
          poster={valid[0].posterUrl || undefined}
          autoPlay
          muted={muted}
          loop={loop}
          playsInline
          preload="metadata"
          onError={(e) => {
            // خطای بارگذاری → لایه را جمع کن تا هیروی گرافیکی اصلی دیده شود
            (e.currentTarget.parentElement as HTMLElement | null)?.style.setProperty("display", "none");
          }}
        />
      ) : (
        /* ===== اسلایدر (تصویر یا ویدیو) — کراس‌فید opacity ===== */
        <div className="absolute inset-0">
          {valid.map((item, i) => {
            const active = i === index;
            return (
              <div
                key={`${item.url}-${i}`}
                className="absolute inset-0"
                style={{
                  opacity: active ? 1 : 0,
                  transition: `opacity ${transitionMs}ms ease-in-out`,
                  willChange: "opacity",
                }}
              >
                {mode === "slider" ? (
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url("${item.url}")` }}
                  />
                ) : (
                  <video
                    className="absolute inset-0 h-full w-full object-cover"
                    src={active ? item.url : undefined} // فقط فعال src دارد → غیرفعاها دانلود نمی‌شوند
                    poster={item.posterUrl || undefined}
                    autoPlay={active}
                    muted={muted}
                    loop={loop}
                    playsInline
                    preload={active ? "auto" : "none"}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ===== لایهٔ تیرهٔ خوانایی — گرادیان عمودی ملایم + شدت کلی ===== */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to top, rgba(3,12,10,${Math.min(0.95, overlayOpacity + 0.25)}) 0%, rgba(3,12,10,${overlayOpacity}) 45%, rgba(3,12,10,${Math.min(0.9, overlayOpacity + 0.1)}) 100%)`,
        }}
      />
    </div>
  );
}

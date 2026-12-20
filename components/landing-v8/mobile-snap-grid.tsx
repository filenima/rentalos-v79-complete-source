import * as React from "react";

/* ============================================================
 * MobileSnapGrid — گرید دسکتاپ / کاروسل اسنپ مدرن در موبایل (v78)
 * ============================================================
 *  • < sm: کاروسل افقی اسکرول-اسنپ (snap-x) با پیش‌نمایش کارت بعدی،
 *    لبه‌های محوشونده، نوار اسکرول مخفی و راهنمای «بکشید».
 *  • ≥ sm: دقیقاً همان گرید قبلی (کلاس‌های grid را caller می‌دهد)؛
 *    کپسول اسلاید با display:contents کاملاً نامرئی می‌شود.
 *  • صفر جاوااسکریپت → صفر هزینهٔ هیدریشن؛ محتوا کامل در DOM می‌ماند
 *    (سئو/ctrl+F سالم) و فقط چیدمان تغییر می‌کند.
 *  • RTL-آگاه: جهت اسکرول از خودِ flex پیروی می‌کند.
 *  • m-perf: بدون transform/JS — scroll-snap روی کامپوزیتور GPU اجرا
 *    می‌شود؛ روی ضعیف‌ترین گوشی هم روان است.
 *
 * CSS پایه در components/landing-v8/landing.css (بخش m-carousel).
 *
 * استفاده:
 *   <MobileSnapGrid gridClassName="sm:grid-cols-2 lg:grid-cols-3" label="...">
 *     {items.map(...)}
 *   </MobileSnapGrid>
 * ============================================================ */

const HIDE_SCROLLBAR = [
  "[scrollbar-width:none]", // Firefox
  "[-ms-overflow-style:none]", // IE/legacy Edge
  "[&::-webkit-scrollbar]:hidden", // Chromium/Safari
].join(" ");

export function MobileSnapGrid({
  children,
  gridClassName = "",
  label,
  cardMinWidth = "78vw",
  className = "",
  gap = "gap-3.5",
  showHint = true,
}: {
  children: React.ReactNode;
  /** کلاس گرید برای ≥ sm — caller تعیین می‌کند (مثلاً "sm:grid-cols-2 lg:grid-cols-3") */
  gridClassName?: string;
  /** aria-label کاروسل موبایل (دسترس‌پذیری) */
  label?: string;
  /** عرض هر اسلاید در موبایل — پیش‌فرض 78vw برای دیدن لبهٔ کارت بعدی */
  cardMinWidth?: string;
  className?: string;
  gap?: string;
  /** نمایش برچسب «برای دیدن همه بکشید» در موبایل */
  showHint?: boolean;
}) {
  return (
    <div className={`relative ${className}`}>
      <div
        role={label ? "group" : undefined}
        aria-roledescription={label ? "کاروسل" : undefined}
        aria-label={label}
        data-snap-scroll=""
        className={[
          // موبایل: کاروسل اسنپ افقی (CSS پایه در landing.css بخش m-carousel)
          `flex ${gap} overflow-x-auto pb-2`,
          HIDE_SCROLLBAR,
          "overscroll-x-contain",
          // دسکتاپ: گرید عادی — دقیقاً همان رفتار قبلی
          `sm:grid sm:overflow-visible sm:pb-0`,
          gridClassName,
        ].join(" ")}
        style={{ "--slide-w": cardMinWidth, scrollPaddingInline: "1rem" } as React.CSSProperties}
      >
        {React.Children.map(children, (child, i) =>
          child == null ? null : (
            <div key={i} data-snap-slide="" data-slide-index={i}>
              {child}
            </div>
          )
        )}
      </div>

      {showHint && (
        <div
          aria-hidden="true"
          className="mt-1.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-muted-foreground/70 sm:hidden"
        >
          {/* موج کوچک سوایپ — سه نقطهٔ متحرک سبک (pure CSS، بدون JS) */}
          <span className="flex items-end gap-[3px]">
            <span className="h-1 w-1 animate-pulse rounded-full bg-current [animation-delay:0ms]" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
          </span>
          برای دیدن همه بکشید
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 -scale-x-100 opacity-70"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 17 5-5-5-5" />
            <path d="M20 12H4" />
          </svg>
        </div>
      )}
    </div>
  );
}

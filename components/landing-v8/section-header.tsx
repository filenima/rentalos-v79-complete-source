import * as React from "react";

// ============================================================
// components/landing-v8/section-header.tsx — تیتر ادیتوریالی بخش‌ها (v8)
// ============================================================
// زبان بصری: مینیمالِ ادیتوریال — eyebrow با نشانِ گرادیانی، تیتر بزرگ
// با زیرخط گرادیانی اختیاری و توضیح خاکستری. همهٔ رنگ‌ها از لایهٔ
// متغیر --lnd-* تغذیه می‌شوند تا با هر مُد روشن/تیره و هر تم رنگی
// (لایهٔ تم در globals.css) بدون تغییر کد هماهنگ بمانند.
// کاملاً سرور-سازگار (بدون state/effect) — بخشی از رندر SSR لندینگ.
// ============================================================

export interface SectionHeaderProps {
  /** برچسب کوچک بالای تیتر (مثلاً «تعرفه شفاف») */
  eyebrow?: string;
  /** تیتر اصلی بخش */
  title: React.ReactNode;
  /** توضیح تک‌خطی/چندخطی زیر تیتر */
  description?: React.ReactNode;
  /** تراز افقی — پیش‌فرض وسط‌چین */
  align?: "center" | "start";
  /** زیرخط گرادیانی زیر تیتر — پیش‌فرض روشن */
  underline?: boolean;
  /** id برای aria-labelledby سکشن والد */
  id?: string;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  underline = true,
  id,
  className = "",
}: SectionHeaderProps) {
  const alignCls = align === "center" ? "items-center text-center" : "items-start text-start";
  return (
    <div className={`flex flex-col gap-3 ${alignCls} ${className}`}>
      {eyebrow ? (
        <span
          className="inline-flex items-center gap-2 rounded-full border border-[var(--lnd-glass-border)] bg-[var(--lnd-glass)] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wide text-[var(--lnd-text)] backdrop-blur-sm"
        >
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--glow, #f59e0b)" }}
            aria-hidden="true"
          />
          <bdi>{eyebrow}</bdi>
        </span>
      ) : null}

      <h2
        id={id}
        className="l8-grad-title text-balance text-2xl font-black leading-[1.35] sm:text-3xl lg:text-[2.1rem]"
      >
        <bdi>{title}</bdi>
        {underline ? (
          <span
            className="mx-auto mt-3 block h-[3px] w-16 rounded-full"
            style={{ background: "var(--lnd-underline-grad, var(--glow, #f59e0b))" }}
            aria-hidden="true"
          />
        ) : null}
      </h2>

      {description ? (
        <p className="max-w-2xl text-balance text-[13.5px] leading-7 text-[var(--lnd-text-muted, var(--lnd-text))] sm:text-sm">
          <bdi>{description}</bdi>
        </p>
      ) : null}
    </div>
  );
}

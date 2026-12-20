"use client";

// ============================================================
// components/landing-v8/count-up.tsx — شمارندهٔ عددی روی اسکرول (v8.2)
// ============================================================
// • وقتی وارد دید شد، عدد از 0 تا «to» با easing نرم بالا می‌رود
// • requestAnimationFrame + تبدیل اعداد فارسی — سبک روی GPU/CPU
// • prefers-reduced-motion → عدد نهایی بی‌درنگ
// ============================================================

import * as React from "react";

export interface CountUpProps {
  to: number;
  from?: number;
  /** مدت انیمیشن میلی‌ثانیه — پیش‌فرض 1600 */
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  /** جداکنندهٔ هزارگان فارسی — پیش‌فرض true */
  separator?: boolean;
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFaDigits(input: string): string {
  return input.replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function formatNumber(value: number, decimals: number, separator: boolean): string {
  const fixed = value.toFixed(decimals);
  if (!separator) return fixed;
  const [int, dec] = fixed.split(".");
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec ? `${withSep}.${dec}` : withSep;
}

export function CountUp({
  to,
  from = 0,
  duration = 1600,
  decimals = 0,
  suffix = "",
  prefix = "",
  className,
  separator = true,
}: CountUpProps) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = React.useState(from);
  const started = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const finish = () => setDisplay(to);

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      finish();
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !started.current) {
            started.current = true;
            io.disconnect();

            const t0 = performance.now();
            const tick = (now: number) => {
              const t = Math.min((now - t0) / duration, 1);
              // easeOutExpo — شروع سریع، فرود نرم
              const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
              setDisplay(from + (to - from) * eased);
              if (t < 1) requestAnimationFrame(tick);
              else finish();
            };
            requestAnimationFrame(tick);
          }
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to, from, duration]);

  return (
    <span ref={ref} className={className} dir="ltr" data-count-to={to}>
      {prefix}
      {toFaDigits(formatNumber(display, decimals, separator))}
      {suffix}
    </span>
  );
}

export default CountUp;

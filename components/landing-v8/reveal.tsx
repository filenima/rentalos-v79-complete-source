"use client";

// ============================================================
// components/landing-v8/reveal.tsx — انیمیشن ورود روی اسکرول (v8.2)
// ============================================================
// همان الگوی reveal-on-scroll موجود در globals.css:
//  • translateY(20px)+opacity:0 → revealed با transition سبک GPU
//  • IntersectionObserver (بدون framer-motion) — سبک برای لپ‌تاپ ضعیف
//  • delay در دو فرمت: ثانیه (0.12) یا میلی‌ثانیه (120) — خودکار تشخیص
//  • prefers-reduced-motion → بی‌درنگ نمایان (قانون CSS موبایل هم هست)
// ============================================================

import * as React from "react";

export interface RevealProps {
  children: React.ReactNode;
  /** تأخیر ورود — ثانیه (0.12) یا میلی‌ثانیه (120) */
  delay?: number;
  className?: string;
  /** تگ عنصر — پیش‌فرض div */
  as?: keyof React.JSX.IntrinsicElements;
  style?: React.CSSProperties;
  id?: string;
  /** آستانهٔ دید — پیش‌فرض 0.15 */
  threshold?: number;
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  as = "div",
  style,
  id,
  threshold = 0.15,
}: RevealProps) {
  const ref = React.useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = React.useState(false);

  // نرمال‌سازی delay: < 1 → ثانیه، >= 1 → میلی‌ثانیه
  const delayMs = delay > 0 ? (delay < 1 ? Math.round(delay * 1000) : Math.round(delay)) : 0;

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // بدون IntersectionObserver (مرورگر خیلی قدیمی) → بی‌درنگ نمایان
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    // احترام به کاربر با حرکت کاهش‌یافته — بدون انیمیشن
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            io.disconnect();
          }
        }
      },
      { threshold: Math.min(Math.max(threshold, 0), 1), rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  const Tag = as as React.ElementType;

  return (
    <Tag
      ref={ref as React.Ref<HTMLElement>}
      id={id}
      className={`reveal-on-scroll${revealed ? " revealed" : ""}${className ? ` ${className}` : ""}`}
      style={{
        ...(delayMs > 0
          ? { transitionDelay: `${delayMs}ms`, ["--reveal-delay" as string]: `${delayMs}ms` }
          : {}),
        ...style,
      }}
    >
      {children}
    </Tag>
  );
}

export default Reveal;

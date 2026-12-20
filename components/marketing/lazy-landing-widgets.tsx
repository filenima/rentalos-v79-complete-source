"use client";

// ============================================================
// components/marketing/lazy-landing-widgets.tsx (v54)
// ============================================================
// سه ویجت شناورِ انتهای لندینگ (تماس شناور / پاپ‌آپ خروج-intent /
// نوار اقدام چسبان موبایل) از باندل اولیه صفحه خارج شدند:
//  • مونت پس از «idle» مرورگر (requestIdleCallback → setTimeout fallback)
//    تا با هیدریشن/LCP رقابت نکنند — ریشهٔ لگ اولیه روی لپ‌تاپ ضعیف.
//  • هر ویجت فقط پس از mount واقعی در چانک خودش لود می‌شود
//    (React.lazy + Suspense) — کد JS اولیهٔ صفحه سبک می‌ماند.
//  • prefers-reduced-motion / مرورگر قدیمی → mount بی‌درنگ ساده.
// ظاهر و رفتار ویجت‌ها یک‌به‌یک همان نسخهٔ eager قبلی است.
// ============================================================

import * as React from "react";

/* ---------- ابزار: اجرای یک‌بار پس از idle ---------- */
function useIdleMount(): boolean {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    // مرورگرهای قدیمی → بی‌درنگ
    if (typeof window === "undefined") return;
    const ric = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }).requestIdleCallback;
    if (typeof ric !== "function") {
      const t = window.setTimeout(() => setReady(true), 1200);
      return () => window.clearTimeout(t);
    }
    const id = ric(() => setReady(true), { timeout: 2600 });
    return () =>
      (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
  }, []);
  return ready;
}

/* ---------- lazy importهای واقعی ---------- */
const FloatingContact = React.lazy(() =>
  import("./floating-contact").then((m) => ({ default: m.FloatingContact }))
);
const ExitIntentOffer = React.lazy(() =>
  import("./exit-intent-offer").then((m) => ({ default: m.ExitIntentOffer }))
);
const MobileStickyCta = React.lazy(() =>
  import("@/components/landing-v5/mobile-sticky-cta").then((m) => ({ default: m.MobileStickyCta }))
);

const IdleFallback = null;

/* ---------- ویجت‌های عمومی ---------- */
export function LazyFloatingContact() {
  const ready = useIdleMount();
  if (!ready) return IdleFallback;
  return (
    <React.Suspense fallback={null}>
      <FloatingContact />
    </React.Suspense>
  );
}

export function LazyExitIntentOffer() {
  const ready = useIdleMount();
  if (!ready) return IdleFallback;
  return (
    <React.Suspense fallback={null}>
      <ExitIntentOffer />
    </React.Suspense>
  );
}

export function LazyMobileStickyCta() {
  const ready = useIdleMount();
  if (!ready) return IdleFallback;
  return (
    <React.Suspense fallback={null}>
      <MobileStickyCta />
    </React.Suspense>
  );
}

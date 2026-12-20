"use client";

// ============================================================
// components/landing-v8/offer-countdown.tsx — شمارش معکوس پایان پیشنهاد ویژه
// ============================================================
// «پیشنهاد ۱۰ مشتری اول: ۳۰٪ تخفیف سال اول» — شمارش معکوس تا پایان
// هفتهٔ کاری جاری (پنجشنبه ۲۳:۵۹ به وقت تهران). بعد از رسیدن، به‌صورت
// خودکار به پایان هفتهٔ بعد می‌چرخد (همیشه زنده، بدون ریست دستی).
// • hydration-safe: اول رندر سرور خنثی، سپس تایمر سمت کلاینت
// • prefers-reduced-motion → بدون انیمیشن چشمک، فقط عدد
// ============================================================

import * as React from "react";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const toFa = (input: string | number) =>
  String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);

/** پایان هفتهٔ کاری جاری (پنجشنبه ۲۳:۵۹:۵۹ به وقت تهران) */
function endOfWorkWeek(now: Date): Date {
  // Tehran = UTC+3:30
  const tehranOffsetMs = 3.5 * 60 * 60 * 1000;
  const tehran = new Date(now.getTime() + tehranOffsetMs + now.getTimezoneOffset() * 60_000);
  // getUTCDay: پنجشنبه = 4
  const day = tehran.getUTCDay();
  const daysUntilThursday = (4 - day + 7) % 7;
  const target = new Date(
    Date.UTC(tehran.getUTCFullYear(), tehran.getUTCMonth(), tehran.getUTCDate() + daysUntilThursday, 23, 59, 59)
  );
  // برگرداندن به وقت محلی مرورگر
  const localTarget = new Date(target.getTime() - tehranOffsetMs - now.getTimezoneOffset() * 60_000);
  // اگر همین الان گذشته → هفتهٔ بعد
  if (localTarget.getTime() <= now.getTime()) {
    return new Date(localTarget.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  return localTarget;
}

function useCountdown() {
  const [remaining, setRemaining] = React.useState<number | null>(null);

  React.useEffect(() => {
    const compute = () => setRemaining(endOfWorkWeek(new Date()).getTime() - Date.now());
    compute();
    const id = window.setInterval(compute, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (remaining === null || remaining <= 0) return null;

  const totalSec = Math.floor(remaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

export function OfferCountdown() {
  const t = useCountdown();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  // قبل از mount → جای‌نگهدار ثابت (جلوگیری از mismatch هیدریشن)
  const cells: Array<{ label: string; value: string }> = mounted && t
    ? [
        { label: "ثانیه", value: toFa(String(t.seconds).padStart(2, "0")) },
        { label: "دقیقه", value: toFa(String(t.minutes).padStart(2, "0")) },
        { label: "ساعت", value: toFa(String(t.hours).padStart(2, "0")) },
        ...(t.days > 0 ? [{ label: "روز", value: toFa(t.days) }] : []),
      ]
    : [
        { label: "ثانیه", value: "۰۰" },
        { label: "دقیقه", value: "۰۰" },
        { label: "ساعت", value: "۰۰" },
      ];

  return (
    <div
      className="l8-countdown flex items-center gap-1.5"
      role="timer"
      aria-label="زمان باقی‌ماندهٔ پیشنهاد ویژه"
      dir="ltr"
    >
      {cells.map((c) => (
        <React.Fragment key={c.label}>
          <span className="flex flex-col items-center rounded-xl border border-border/70 bg-muted/40 px-2.5 py-1.5 min-w-[3rem]">
            <span className="tnum text-sm font-extrabold tabular-nums leading-none text-foreground">
              {c.value}
            </span>
            <span className="mt-1 text-[9px] font-medium text-muted-foreground">{c.label}</span>
          </span>
          <span className="text-muted-foreground/50" aria-hidden="true">
            :
          </span>
        </React.Fragment>
      ))}
      <span className="sr-only">تا پایان پیشنهاد ویژه</span>
    </div>
  );
}

export default OfferCountdown;

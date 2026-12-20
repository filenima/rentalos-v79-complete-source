import Link from "next/link";
import { PlayCircle, MessageSquareText, FileSignature, CalendarCheck2, Wrench, TrendingUp, ArrowLeft, CheckCircle2, XCircle, Clock } from "lucide-react";
import { db } from "@/lib/db";
import { toPersianDigits as fa } from "@/lib/persian";

/* ============================================================
 * money-media-section.tsx — ویدیو + اینفوگرافیک صفحهٔ پول‌ساز (v78)
 * ============================================================
 * درخواست مالک: «در صفحهٔ پول‌ساز ویدیو و اینفوگرافیک بگذار».
 *  • بخش ۱ — ویدیوی محصول: اگر سوپرادمین کلید hero_demo_video_url را
 *    تنظیم کرده باشد، پلیر بومی با پوستر رندر می‌شود (preload=metadata —
 *    بدون دانلود خودکار، LCP دست‌نخورده). در نبود ویدیو، کارت «تور محصول»
 *    با دکمهٔ دموی زنده نمایش داده می‌شود (همان رفتار هیرو — بدون لینک مرده).
 *  • بخش ۲ — اینفوگرافیک «مسیر پول»: دیاگرام پنج‌مرحله‌ای چرخهٔ درآمد
 *    اجاره‌ای + نوار مقایسهٔ اکسل/رنتال. تماماً سرور-رندر با CSS — صفر JS،
 *    ریسپانسیو (اسکرول-اسنپ موبایل) و سازگار با RTL.
 *  • سئو: VideoObject در صورت وجود ویدیو + aria-label کامل.
 * ============================================================ */

/** خواندن ویدیوی دمو از SystemSettings (کلید v72 — همان هیرو) */
async function getDemoVideoUrl(): Promise<string | null> {
  try {
    const row = await db.systemSettings.findUnique({
      where: { key: "hero_demo_video_url" },
      select: { value: true },
    });
    return row?.value?.trim() || null;
  } catch {
    return null;
  }
}

/* ---------- مراحل اینفوگرافیک ---------- */
const FLOW_STEPS = [
  {
    icon: MessageSquareText,
    title: "استعلام",
    value: "پاسخ دقیقه‌ای",
    desc: "مشتری از واتساپ یا فرم سایت می‌پرسد؛ موجودی و قیمت لحظه‌ای جلوی شماست.",
    color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    icon: FileSignature,
    title: "قرارداد + ودیعه",
    value: "۱۰ دقیقه، دیجیتال",
    desc: "قالب آماده با امضای الکترونیکی؛ چک تضمینی و شرط خسارت مکتوب.",
    color: "text-teal-600 bg-teal-500/10 border-teal-500/20",
  },
  {
    icon: CalendarCheck2,
    title: "رزرو بدون تداخل",
    value: "تقویم زندهٔ موجودی",
    desc: "دوبوک‌گیری از روز اول صفر می‌شود؛ بهره‌وری ناوگان دیده می‌شود.",
    color: "text-emerald-700 bg-emerald-600/10 border-emerald-600/20",
  },
  {
    icon: Wrench,
    title: "تحویل و نگهداشت",
    value: "چک‌لیست + یادآور سرویس",
    desc: "هر تحویل با عکس و امضا ثبت؛ سرویس دوره‌ای خودکار یادآوری می‌شود.",
    color: "text-teal-700 bg-teal-600/10 border-teal-600/20",
  },
  {
    icon: TrendingUp,
    title: "تسویه و سود",
    value: "گزارش هر دستگاه",
    desc: "ودیعه تسویه، خسارت کسر و سود خالص هر تجهیز لحظه‌ای دیده می‌شود.",
    color: "text-emerald-800 bg-emerald-700/10 border-emerald-700/20",
  },
] as const;

/* ---------- مقایسهٔ اکسل vs رنتال ---------- */
const COMPARE_ROWS = [
  { label: "پاسخ به استعلام مشتری", excel: "چند ساعت (چک‌کردن دفترچه)", rental: "کمتر از ۱ دقیقه", pct: 95 },
  { label: "خطای رزرو دوگانه", excel: "ماهانه چند مورد پرهزینه", rental: "صفر — تقویم مسدود می‌کند", pct: 100 },
  { label: "صدور قرارداد و امضا", excel: "چاپ، رفت‌وآمد، ۱ تا ۲ روز", rental: "۱۰ دقیقه، دیجیتال", pct: 90 },
  { label: "گزارش سود هر دستگاه", excel: "پایان ماه، با خطای دستی", rental: "لحظه‌ای و خودکار", pct: 92 },
] as const;

export async function MoneyMediaSection() {
  const videoUrl = await getDemoVideoUrl();

  return (
    <section className="cv-auto mt-20" aria-label="ویدیوی معرفی و اینفوگرافیک مسیر درآمد">
      {/* ================= بخش ۱: ویدیو ================= */}
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          قبل از پرداخت، محصول را ببینید
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
          در ۹۰ ثانیه ببینید یک استعلام چطور به قرارداد امضاشده، ودیعهٔ ثبت‌شده و گزارش
          سود تبدیل می‌شود — همان مسیری که اینفوگرافیک پایین آن را باز کرده است.
        </p>
      </div>

      <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border/70 bg-slate-950 shadow-lg">
        {videoUrl ? (
          <>
            <video
              className="aspect-video w-full bg-slate-950"
              controls
              preload="metadata"
              playsInline
              poster="/images/hero-dashboard.avif"
            >
              <source src={videoUrl} />
              مرورگر شما پخش ویدیو را پشتیبانی نمی‌کند.
            </video>
            {/* VideoObject — فقط وقتی ویدیو واقعی هست */}
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "VideoObject",
                  name: "دموی محصول رنتال — از استعلام تا سود",
                  description:
                    "ویدیوی ۹۰ ثانیه‌ای مسیر کامل مدیریت اجاره تجهیزات در رنتال: استعلام، قرارداد دیجیتال، تقویم رزرو، ودیعه و گزارش سود.",
                  thumbnailUrl: "/images/hero-dashboard.avif",
                  uploadDate: new Date().toISOString().slice(0, 10),
                }),
              }}
            />
          </>
        ) : (
          /* حالت بدون ویدیو — کارت تور محصول با رفتار هیرو (دموی زنده) */
          <div className="relative aspect-video w-full">
            {/* پس‌زمینهٔ گرید متحرک — CSS خالص */}
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(16,185,129,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,.14) 1px, transparent 1px)",
                backgroundSize: "36px 36px",
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs text-emerald-300">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                تور محصول — {fa(90)} ثانیه
              </div>
              <p className="max-w-md text-lg font-bold leading-8 text-white sm:text-xl">
                استعلام → قرارداد امضاشده → ودیعه → سود هر دستگاه
              </p>
              <p className="max-w-md text-sm leading-6 text-slate-300">
                همین حالا بدون نصب و بدون کارت بانکی، با داده‌های نمونه امتحان کنید.
              </p>
              <Link
                href="/auth?start=demo"
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <PlayCircle className="h-5 w-5" aria-hidden="true" />
                تماشای دموی زنده
              </Link>
              <span className="text-[11px] text-slate-400">
                ویدیوی معرفی به‌زودی — هم‌اکنون دموی تعاملی در دسترس است
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ================= بخش ۲: اینفوگرافیک ================= */}
      <div className="mt-16 mb-8 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          اینفوگرافیک: مسیر پول در کسب‌وکار اجاره
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
          پنج ایستگاهی که هر تومان درآمد از آن عبور می‌کند — و جایی که اکسل در هر
          ایستگاه، پول و اعتبار شما را نشت می‌دهد.
        </p>
      </div>

      {/* زنجیرهٔ ۵ مرحله‌ای — دسکتاپ: ردیف با فلش؛ موبایل: اسکرول-اسنپ */}
      <ol
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible"
        aria-label="پنج مرحلهٔ چرخهٔ درآمد اجاره‌ای"
      >
        {FLOW_STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <li
              key={step.title}
              className="relative min-w-[72%] snap-center sm:min-w-0"
            >
              <div className={`flex h-full flex-col rounded-xl border p-4 ${step.color}`}>
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/70 dark:bg-white/10">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-black opacity-50">{fa(i + 1)}</span>
                </div>
                <p className="mt-3 text-sm font-extrabold text-foreground">{step.title}</p>
                <p className="mt-0.5 text-xs font-bold opacity-90">{step.value}</p>
                <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{step.desc}</p>
              </div>
              {/* فلش بین مراحل — فقط دسکتاپ */}
              {i < FLOW_STEPS.length - 1 && (
                <ArrowLeft
                  className="absolute -left-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-emerald-600/60 sm:block"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>

      {/* نوار مقایسه: اکسل vs رنتال */}
      <div className="mt-10 overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-b from-emerald-500/5 to-transparent p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <XCircle className="h-4 w-4 text-rose-500" aria-hidden="true" />
            مدیریت با اکسل و دفترچه
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            مدیریت با رنتال
          </span>
        </div>
        <div className="space-y-4">
          {COMPARE_ROWS.map((row) => (
            <div key={row.label}>
              <p className="mb-1.5 text-sm font-semibold text-foreground">{row.label}</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-3">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                  <span>{row.excel}</span>
                </div>
                <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <span className="relative z-10">{row.rental}</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 bg-emerald-500/15"
                    style={{ width: `${row.pct}%` }}
                  />
                  <span className="relative z-10 shrink-0 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] text-white">
                    {fa(row.pct)}٪ بهتر
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-[11px] leading-5 text-muted-foreground">
          ارقام بر پایهٔ بازخورد مشتریان فعال و میانگین بهبود پس از مهاجرت از اکسل است؛
          نتیجهٔ دقیق کسب‌وکار شما به اندازهٔ ناوگان و نظم داده‌برداری بستگی دارد.
        </p>
      </div>
    </section>
  );
}

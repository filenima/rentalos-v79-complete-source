import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Handshake,
  Layers,
  LineChart,
  Percent,
  ShieldCheck,
  Sparkles,
  Wallet,
  KeyRound,
  GraduationCap,
  BadgeCheck,
} from "lucide-react";
import { PartnerRequestForm } from "@/components/partner-request-form";
import { NewsletterWidget } from "@/components/newsletter-widget";
import { Reveal } from "@/components/ux/reveal";
import { Badge } from "@/components/ui/badge";
import { generateBreadcrumbSchema, generateFaqSchema, SITE_URL } from "@/lib/seo";
import type { FaqItem } from "@/lib/seo";

const url = `${SITE_URL}/partners/agency`;

export const metadata: Metadata = {
  title: "نمایندگی شرکت‌های مشاور | خرید عمده لایسنس رنتال با ۳۵٪ تخفیف",
  description:
    "برنامهٔ نمایندگی رنتال برای شرکت‌های مشاور کسب‌وکار: خرید پکیج لایسنس با تخفیف عمده ۲۵ تا ۳۵٪، برندینگ اختصاصی، پنل مدیریت لایسنس و پشتیبانی اولویت‌دار — درآمد تکرارشونده از هر مشتری اجاره‌ای.",
  keywords: [
    "نمایندگی نرم افزار اجاره",
    "برنامه نمایندگی رنتال",
    "خرید عمده لایسنس",
    "همکاری شرکت مشاور",
    "white label نرم افزار اجاره",
    "کمیسیون فروش SaaS اجاره",
    "نمایندگی سیستم اجاره تجهیزات",
  ],
  alternates: { canonical: "/partners/agency" },
  openGraph: {
    title: "نمایندگی شرکت‌های مشاور رنتال — خرید عمده لایسنس با تخفیف تا ۳۵٪",
    description:
      "پکیج لایسنس عمده + برندینگ اختصاصی + پنل مدیریت لایسنس؛ مدل درآمدی تکرارشونده برای شرکت‌های مشاور.",
    type: "website",
    url,
  },
  robots: { index: true, follow: true },
};

/* ---------------- دادهٔ صفحه ---------------- */

const PACK_TIERS = [
  {
    name: "پکیج برنزی",
    licenses: "۳ لایسنس",
    discount: "۲۵٪",
    perks: ["پنل مدیریت لایسنس", "راهنمای فروش", "کد نمایندگی"],
  },
  {
    name: "پکیج نقره‌ای",
    licenses: "۵ لایسنس",
    discount: "۳۰٪",
    perks: ["همهٔ مزایای برنزی", "لوگوی شما روی پنل مشتری", "جلسهٔ مشترک فروش"],
    popular: true,
  },
  {
    name: "پکیج طلایی",
    licenses: "۱۰+ لایسنس",
    discount: "۳۵٪",
    perks: ["همهٔ مزایای نقره‌ای", "دادهٔ دموی اختصاصی", "پشتیبانی اولویت‌دار SLA", "بازاریابی مشترک"],
  },
] as const;

const agencyFaqs: FaqItem[] = [
  {
    q: "تفاوت نمایندگی با برنامهٔ شراکت (Affiliate) چیست؟",
    a: "در شراکت، شما مشتری را معرفی می‌کنید و کمیسیون ۱۵-۲۰٪ می‌گیرید؛ فروش، فاکتور و پشتیبانی با خود ماست. در نمایندگی، شما پکیج لایسنس را با تخفیف عمده می‌خرید، به نام شرکت خودتان به مشتری می‌فروشید، قیمت‌گذاری با شماست و حاشیهٔ سود ۲۵ تا ۳۵٪ (و بیشتر با خدمات پیاده‌سازی) با شما می‌ماند.",
  },
  {
    q: "لایسنس‌ها چگونه تحویل و فعال می‌شوند؟",
    a: "پس از عقد قرارداد نمایندگی، پکیج لایسنس شما در پنل اختصاصی ثبت می‌شود. هر لایسنس یک کلید یکتا دارد که با ثبت مشتری فعال می‌شود؛ اعتبار آن از تاریخ فعال‌سازی مشتری شروع می‌شود نه از خرید شما — یعنی هیچ لایسنسی در انبار شما «کهنه» نمی‌شود.",
  },
  {
    q: "آیا می‌توانیم لوگوی خودمان را روی نرم‌افزار بگذاریم؟",
    a: "بله — از پکیج نقره‌ای به بالا، برندینگ اختصاصی (لوگو، نام و رنگ سازمانی شما) روی پنل مشتریان شما اعمال می‌شود؛ مشتری، نرم‌افزار را با برند شما تجربه می‌کند.",
  },
  {
    q: "تمدید سال‌های بعد هم تعلق می‌گیرد؟",
    a: "بله؛ تمدید سالانهٔ هر لایسنسی که شما فروخته‌اید با همان تخفیف پکیج شما انجام می‌شود. یعنی هر مشتری، یک جریان درآمد تکرارشوندهٔ سالانه برای شرکت شما می‌سازد، نه فقط یک فروش یک‌باره.",
  },
  {
    q: "شرایط ورود به برنامه چیست؟",
    a: "حداقل شرط، فعالیت رسمی مشاورهٔ کسب‌وکار (پروانهٔ کسب/ثبت شرکت) و پذیرش قرارداد نمایندگی است. برای پکیج طلایی، سابقهٔ همکاری با دست‌کم ۳ کسب‌وکار صنعتی یا خدماتی بررسی می‌شود.",
  },
  {
    q: "پشتیبانی مشتری نهایی با کیست؟",
    a: "لایهٔ اول پشتیبانی (آموزش و راه‌اندازی اولیه) معمولاً با نماینده است — چون مشتری شماست و اعتمادش به شماست. پشتیبانی فنی سطح ۲ (باگ، زیرساخت) با تیم رنتال است و در پکیج طلایی SLA اولویت‌دار دارد.",
  },
];

const CONSULTANT_BENEFITS = [
  {
    icon: KeyRound,
    title: "پکیج لایسنس با تخفیف عمده",
    desc: "۲۵ تا ۳۵٪ تخفیف روی قیمت فهرستی؛ اعتبار هر لایسنس از فعال‌سازی مشتری شروع می‌شود — بدون ریسک کهنه‌شدن.",
  },
  {
    icon: Layers,
    title: "برندینگ اختصاصی (White-label)",
    desc: "لوگو، نام و رنگ سازمانی شما روی پنل؛ مشتری نرم‌افزار را با برند شرکت مشاورهٔ شما تجربه می‌کند.",
  },
  {
    icon: LineChart,
    title: "درآمد تکرارشونده",
    desc: "تمدید سالانه با همان تخفیف شما؛ هر مشتری اجاره‌ای یک جریان درآمد سالانهٔ پایدار می‌سازد + درآمد خدمات پیاده‌سازی.",
  },
  {
    icon: ShieldCheck,
    title: "پنل مدیریت لایسنس",
    desc: "وضعیت لحظه‌ای همهٔ لایسنس‌ها: فعال/غیرفعال، تاریخ انقضا، پلن و مشتری متصل — شفاف و بدون تماس تلفنی.",
  },
  {
    icon: GraduationCap,
    title: "آموزش و گواهینامهٔ فروش",
    desc: "دورهٔ رایگان تیم فروش شما + مستندات پیاده‌سازی + دموی آمادهٔ ۱۰ دقیقه‌ای برای جلسات مشاوره.",
  },
  {
    icon: BadgeCheck,
    title: "پشتیبانی SLA و هم‌فروشی",
    desc: "پکیج طلایی: پشتیبانی فنی اولویت‌دار + حضور کارشناس رنتال در جلسات پایپ‌لاین‌های بزرگ شما.",
  },
];

/* ---------------- اسکیماهای سئو ---------------- */

const breadcrumbSchema = generateBreadcrumbSchema([
  { name: "خانه", url: SITE_URL },
  { name: "برنامهٔ شراکت", url: `${SITE_URL}/partners` },
  { name: "نمایندگی شرکت‌های مشاور", url },
]);

const faqSchema = generateFaqSchema(agencyFaqs);

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "برنامهٔ نمایندگی رنتال برای شرکت‌های مشاور",
  serviceType: "Reseller / White-label SaaS Licensing",
  provider: { "@type": "Organization", name: "رنتال", url: SITE_URL },
  areaServed: "IR",
  description:
    "خرید پکیج لایسنس نرم‌افزار مدیریت اجاره تجهیزات با تخفیف عمده ۲۵-۳۵٪، برندینگ اختصاصی و پنل مدیریت لایسنس برای شرکت‌های مشاور کسب‌وکار.",
  offers: PACK_TIERS.map((t) => ({
    "@type": "Offer",
    name: `${t.name} — ${t.licenses}`,
    description: `تخفیف ${t.discount} روی قیمت فهرستی`,
  })),
};

/* ---------------- صفحه ---------------- */

export default function AgencyPartnersPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([serviceSchema, faqSchema, breadcrumbSchema])
            .replace(/</g, "\\u003c"),
        }}
      />
      <div className="flex min-h-screen flex-col bg-background">
        <main className="flex-1">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
            {/* هدر */}
            <Reveal>
              <div className="text-center">
                <Badge variant="outline" className="gap-1.5">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ویژهٔ شرکت‌های مشاور کسب‌وکار
                </Badge>
                <h1 className="mt-5 text-balance text-3xl font-extrabold leading-[1.3] tracking-tight text-foreground sm:text-4xl">
                  نمایندگی رنتال؛ نرم‌افزار اجاره را با برند خودتان بفروشید
                </h1>
                <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-8 text-muted-foreground">
                  مشتری‌های شما — شرکت‌های اجاره‌ای صنعتی، مجالس و خدماتی — به دیجیتال‌شدن نیاز دارند.
                  با پکیج لایسنس عمده، برندینگ اختصاصی و پنل مدیریت لایسنس، این نیاز را به
                  <strong className="font-bold text-foreground"> جریان درآمد تکرارشوندهٔ شرکت خودتان </strong>
                  تبدیل کنید.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <Badge variant="outline">تخفیف عمده ۲۵ تا ۳۵٪</Badge>
                  <Badge variant="outline">تمدید سالانه با تخفیف شما</Badge>
                  <Badge variant="outline">بدون ریسک کهنه‌شدن لایسنس</Badge>
                </div>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href="#agency-form"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/30 active:translate-y-0"
                  >
                    <Handshake className="h-4 w-4" aria-hidden />
                    دریافت مشاورهٔ نمایندگی
                  </a>
                  <Link
                    href="/partners"
                    prefetch={false}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-bold text-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md active:translate-y-0"
                  >
                    <Percent className="h-4 w-4" aria-hidden />
                    مدل کمیسیونی (Affiliate)
                  </Link>
                </div>
              </div>
            </Reveal>

            {/* مقایسهٔ دو مدل */}
            <Reveal delay={120} className="mt-14">
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                      <Percent className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-foreground">مدل کمیسیونی — شراکت</h2>
                      <p className="text-xs text-muted-foreground">شروع بدون سرمایه؛ مناسب شروع کار</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm leading-7 text-muted-foreground">
                    <li>· معرفی مشتری → کمیسیون ۱۵-۲۰٪ هر فروش + ۱۰٪ تمدیدها</li>
                    <li>· فروش، فاکتور و پشتیبانی با رنتال</li>
                    <li>· بدون خرید لایسنس و بدون برندینگ</li>
                    <li>· مناسب بلاگرها و معرف‌های تک‌رکورد</li>
                  </ul>
                  <Link href="/partners" prefetch={false} className="mt-4 inline-block text-sm font-bold text-primary hover:underline">
                    جزئیات شراکت ←
                  </Link>
                </div>
                <div className="relative rounded-2xl border-2 border-primary/50 bg-card p-6 shadow-lg shadow-primary/10">
                  <span className="absolute -top-3 right-5 rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold text-primary-foreground">
                    ویژهٔ شرکت‌های مشاور
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <KeyRound className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-base font-extrabold text-foreground">مدل نمایندگی — همین صفحه</h2>
                      <p className="text-xs text-muted-foreground">تجارت‌سازی؛ مناسب شرکت‌های مشاور</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm leading-7 text-foreground">
                    <li>· خرید پکیج لایسنس با ۲۵-۳۵٪ تخفیف → فروش با قیمت خودتان</li>
                    <li>· برندینگ اختصاصی روی پنل مشتری</li>
                    <li>· تمدید سالانه با تخفیف شما = درآمد تکرارشونده</li>
                    <li>· + درآمد خدمات مشاوره و پیاده‌سازی</li>
                  </ul>
                </div>
              </div>
            </Reveal>

            {/* پکیج‌ها */}
            <Reveal delay={150} className="mt-14">
              <div className="text-center">
                <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">پکیج‌های نمایندگی</h2>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  تخفیف روی قیمت فهرستی پلن‌ها (شروع ۱۹ / رشد ۳۹ / سازمانی ۷۹ میلیون تومان سالانه) —
                  ترکیب پلن‌ها در هر پکیج آزاد است.
                </p>
              </div>
              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {PACK_TIERS.map((tier, i) => (
                  <Reveal key={tier.name} delay={i * 80}>
                    <div
                      className={`relative flex h-full flex-col rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
                        "popular" in tier && tier.popular
                          ? "border-primary/60 bg-primary/[0.04] shadow-lg shadow-primary/10"
                          : "border-border bg-card"
                      }`}
                    >
                      {"popular" in tier && tier.popular ? (
                        <span className="absolute -top-3 right-5 rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold text-primary-foreground">
                          پرطرفدارترین
                        </span>
                      ) : null}
                      <h3 className="text-base font-extrabold text-foreground">{tier.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{tier.licenses}</p>
                      <p className="mt-4 text-3xl font-black text-primary">{tier.discount}</p>
                      <p className="text-xs text-muted-foreground">تخفیف قیمت فهرستی</p>
                      <ul className="mt-5 flex-1 space-y-2 text-sm leading-7 text-muted-foreground">
                        {tier.perks.map((p) => (
                          <li key={p} className="flex items-start gap-2">
                            <Sparkles className="mt-1.5 h-3.5 w-3.5 shrink-0 text-primary/70" aria-hidden="true" />
                            {p}
                          </li>
                        ))}
                      </ul>
                      <a
                        href="#agency-form"
                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
                      >
                        استعلام {tier.name}
                      </a>
                    </div>
                  </Reveal>
                ))}
              </div>
              <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
                پکیج بزرگ‌تر یا ترکیبی؟ در فرم پایین بنویسید — قرارداد سفارشی می‌بندیم.
              </p>
            </Reveal>

            {/* مثال درآمدی */}
            <Reveal delay={100} className="mt-14">
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-lg shadow-black/[0.03]">
                <div className="border-b border-border bg-primary/[0.06] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                    <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
                    مثال درآمدی سال اول — پکیج نقره‌ای (۵ لایسنس پلن رشد)
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs">
                        <th className="px-4 py-3 text-right font-bold text-foreground">ردیف</th>
                        <th className="px-4 py-3 text-right font-bold text-foreground">محاسبه</th>
                        <th className="px-4 py-3 text-right font-bold text-foreground">مبلغ (تومان)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { row: "قیمت فهرستی ۵ لایسنس رشد", calc: "۵ × ۳۹٬۰۰۰٬۰۰۰", amount: "۱۹۵٬۰۰۰٬۰۰۰" },
                        { row: "هزینهٔ خرید شما (با ۳۰٪ تخفیف)", calc: "۱۹۵٬۰۰۰٬۰۰۰ × ۰٫۷", amount: "۱۳۶٬۵۰۰٬۰۰۰" },
                        { row: "فروش به مشتریان (قیمت فهرستی)", calc: "۵ × ۳۹٬۰۰۰٬۰۰۰", amount: "۱۹۵٬۰۰۰٬۰۰۰" },
                        { row: "حاشیهٔ نرم‌افزار", calc: "فروش − خرید", amount: "۵۸٬۵۰۰٬۰۰۰" },
                        { row: "+ خدمات پیاده‌سازی هر مشتری", calc: "۵ × ~۱۵٬۰۰۰٬۰۰۰", amount: "~۷۵٬۰۰۰٬۰۰۰" },
                        { row: "= درآمد ناخالص سال اول", calc: "نرم‌افزار + پیاده‌سازی", amount: "~۱۳۳٬۵۰۰٬۰۰۰" },
                        { row: "تمدید سال دوم (فقط نرم‌افزار)", calc: "همان ۳۰٪ تخفیف تمدید می‌شود", amount: "۵۸٬۵۰۰٬۰۰۰ / سال" },
                      ].map((r, i, arr) => (
                        <tr
                          key={r.row}
                          className={`border-b border-border/50 transition-all duration-200 hover:bg-muted/40 ${
                            i === arr.length - 2 ? "bg-primary/[0.05] font-extrabold" : ""
                          } ${i === arr.length - 1 ? "bg-primary/[0.08] font-extrabold text-primary" : ""}`}
                        >
                          <td className="px-4 py-3 text-muted-foreground">{r.row}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground" dir="rtl">{r.calc}</td>
                          <td className="px-4 py-3 font-bold">{r.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-border/60 bg-muted/30 px-4 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                  اعداد بر اساس قیمت فهرستی فعلی پلن رشد؛ قیمت‌گذاری فروش و خدمات پیاده‌سازی با شماست.
                </p>
              </div>
            </Reveal>

            {/* مزایا */}
            <Reveal delay={80} className="mt-14">
              <h2 className="text-center text-xl font-extrabold text-foreground sm:text-2xl">
                چرا شرکت‌های مشاور نمایندهٔ رنتال می‌شوند؟
              </h2>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {CONSULTANT_BENEFITS.map((b, i) => (
                  <Reveal key={b.title} delay={i * 60}>
                    <div className="h-full rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <b.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 text-sm font-extrabold text-foreground">{b.title}</h3>
                      <p className="mt-1.5 text-xs leading-6 text-muted-foreground">{b.desc}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>

            {/* فرم */}
            <section id="agency-form" aria-labelledby="agency-form-title" className="mt-14 scroll-mt-24">
              <div className="mb-6 text-center">
                <h2 id="agency-form-title" className="text-xl font-extrabold text-foreground sm:text-2xl">
                  درخواست نمایندگی شرکت مشاورهٔ شما
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  اطلاعات شرکت و پایپ‌لاین فعلی‌تان را ثبت کنید؛ طی ۲ روز کاری جلسهٔ آنلاین پکیج،
                  قیمت‌گذاری و قرارداد هماهنگ می‌شود.
                </p>
              </div>
              <div className="mx-auto max-w-2xl">
                <PartnerRequestForm />
              </div>
            </section>

            {/* لینک‌های داخلی */}
            <section aria-label="صفحات مرتبط" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { href: "/partners", title: "برنامهٔ شراکت (کمیسیونی)", desc: "۱۵-۲۰٪ کمیسیون بدون سرمایه‌گذاری" },
                { href: "/pricing", title: "قیمت و پلن‌ها", desc: "شروع، رشد و سازمانی — مبنای محاسبهٔ تخفیف" },
                { href: "/features", title: "امکانات رنتال", desc: "تقویم اجاره، قرارداد، ودیعه، دیرکرد و…" },
                { href: "/case-studies", title: "مطالعات موردی", desc: "نتیجهٔ واقعی مشتریان — ابزار جلسات فروش شما" },
                { href: "/industries", title: "صنایع هدف", desc: "۲۱ صنعت اجاره‌ای — نقشهٔ بازار برای مشاوران" },
                { href: "/blog", title: "بلاگ تخصصی اجاره", desc: "محتوای آموزشی برای کمپین‌های ایمیلی شما" },
              ].map((l) => (
                <Link key={l.href} href={l.href} prefetch={false} className="group">
                  <div className="h-full rounded-xl border border-border/70 bg-card p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md">
                    <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">{l.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{l.desc}</p>
                  </div>
                </Link>
              ))}
            </section>

            <div className="mt-12">
              <NewsletterWidget source="partners-agency" />
            </div>
          </div>
        </main>

        <footer className="mt-auto border-t border-border bg-muted/30 py-6">
          <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground">
            رنتال — نرم‌افزار مدیریت اجاره تجهیزات ·{" "}
            <Link href="/partners" prefetch={false} className="transition-colors hover:text-foreground">
              برنامهٔ شراکت
            </Link>{" "}
            ·{" "}
            <Link href="/" prefetch={false} className="transition-colors hover:text-foreground">
              صفحهٔ اصلی
            </Link>
          </div>
        </footer>
      </div>
    </>
  );
}

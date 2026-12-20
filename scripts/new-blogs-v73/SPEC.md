# قرارداد محتوای ۹۰ وبلاگ جدید (v73) — الزامات غیرقابل مذاکره

هر فایل batch یک ماژول TypeScript است که آرایه‌ای از `NewPostSpec` صادر می‌کند.

## فرمت فایل (دقیقاً همین ساختار)

```ts
// batch-XX — [نام گروه]
export interface NewPostSpec {
  slug: string;          // اسلاگ یکتای لاتین kebab-case
  title: string;         // عنوان جذاب فارسی 50-70 کاراکتر
  excerpt: string;       // چکیده 140-175 کاراکتر
  coverImage: string;    // از public/images/ (فقط .avif موجود)
  category: string;      // یکی از: «مدیریت اجاره» | «اجاره تجهیزات» | «بازاریابی و رشد» | «قرارداد و حقوق» | «مالی و مالیات»
  tags: string[];        // 6-10 کلیدواژه فارسی
  metaTitle: string;     // ≤ 60 کاراکتر
  metaDescription: string; // ≤ 155 کاراکتر
  focusKeyword: string;  // کلیدواژه کانونی
  html: string;          // محتوای کامل HTML — حداقل 3000 کلمه
}

export const BATCH: NewPostSpec[] = [ /* 6 پست */ ];
```

## الزامات محتوا (برای هر پست)

1. **حداقل ۳۰۰۰ کلمه** — شمارش با حذف تگ‌های HTML (متن خالص). هدف: 3100-3600 کلمه. کمتر از 3000 = رد.
2. **بدون h1** — صفحه خودش h1 را رندر می‌کند. ساختار از h2 شروع شود.
3. **حداقل ۸ بخش h2** + چند h3 — عناوین جذاب و حرفه‌ای (نه خشک و آموزشیِ کلیشه‌ای).
4. **حداقل ۲ جدول HTML** (`<table>` با thead/tbody) — جدول‌های مقایسه، تعرفه، چک‌لیست.
5. **حداقل ۳ لیست ul/ol** — چک‌لیست‌ها، نکات، مراحل.
6. **بخش پرسش‌های متداول (FAQ)** — ۵-۶ سؤال با h3 و پاسخ ۳-۵ جمله‌ای در انتهای مقاله.
7. **حداقل ۴ لینک داخلی** به این مسیرهای واقعی:
   - `/blog/rental-equipment-management-guide` (پیلار اصلی — حداقل یک‌بار)
   - `/pricing` (حداکثر ۲ بار)
   - `/roi-calculator`
   - `/cities`
   - لینک با anchor متن فارسی طبیعی: `<a href="/pricing">تعرفه‌های رنتال</a>`
8. **بخش جمع‌بندی + CTA** در پایان — دعوت طبیعی به امتحان رنتال (نرم‌افزار مدیریت اجاره رنتال) بدون تبلیغ اغراق‌آمیز.
9. **صفر ایموجی، صفر کاراکتر CJK.** ارقام داخل متن فارسی باشند (۱۴۰۴، ۲۰۲۵) — حداکثر ۵ رقم لاتین مجاز.
10. **محتوای غنی و عمیق:** سناریوهای واقعی، اعداد و مثال‌های محاسبه‌ای، تجربهٔ میدانی، جدول مقایسه گزینه‌ها، خطاهای رایج و راه‌حل. متن باید برای مدیر شرکت اجاره‌ای بنویسد که می‌خواهد تصمیم آگاهانه بگیرد. از کلی‌گویی و پرگویی مصنوعی پرهیز شود — هر پاراگراف باید اطلاعات واقعی جدید داشته باشد.
11. **SEO:** focusKeyword در ۱۰۰ کلمه اول، در حداقل ۲ h2، و در metaTitle باشد. مترادف‌ها و کلیدواژه‌های LSI طبیعی پخش شوند (keyword stuffing ممنوع).
12. **GEO/AI-SEO:** پاسخ مستقیم و قابل استناد در پاراگراف‌های اول؛ آمار مشخص؛ ساختار پرسش-پاسخ؛ عبارات «طبق تجربه فعالان بازار ایران...».

## سبک نگارش
- فارسی روان و حرفه‌ای؛ لحن مشاور خبره؛ دوم‌شخص جمع (شما).
- شروع با سناریو یا درد واقعی مشتری (hook).
- پاراگراف‌های ۳-۶ جمله‌ای.
- به‌جای «در این مقاله بررسی می‌کنیم» با محتوای واقعی شروع کنید.

## عکس‌های موجود (فقط این‌ها — پسوند .avif)
rental-generator, rental-coldstorage, rental-construction, rental-safety, rental-excavator, rental-crane-truck, rental-camera-gear, rental-camera-stabilizer, rental-drone, rental-event, rental-event-hall, rental-stage-lighting, rental-led-screen, rental-photobooth, rental-toilet-trailer, rental-logistics, rental-tehran, rental-delivery, rental-agriculture, rental-medical, rental-medical-home, rental-tools, rental-maintenance, rental-laptops, rental-vr, rental-coffee, rental-conference, rental-hero-fleet, rental-equipment-yard, rental-asset-roi, rental-qr-scan, rental-podcast

مسیر کامل: `/images/rental-generator.avif` مثال. داخل متن هم می‌توانید ۱-۲ تصویر دیگر مرتبط embed کنید:
`<img src="/images/rental-maintenance.avif" alt="توضیح فارسی" loading="lazy" width="1200" height="630" />`

## اعتبارسنجی نهایی (قبل از تحویل فایل حتماً چک کنید)
- هر ۶ پست ≥ 3000 کلمه
- metaTitle ≤ 60 و metaDescription ≤ 155 کاراکتر
- slug یکتا و لاتین
- هیچ h1 در html
- جدول ≥ ۲، h2 ≥ ۸، لینک داخلی ≥ ۴، FAQ ≥ ۵
- TypeScript معتبر (کوتیشن‌ها escape شده در رشته‌های template literal)

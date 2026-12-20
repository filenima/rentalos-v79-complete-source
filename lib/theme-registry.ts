// توجه: این فایل عمداً «use client» ندارد — ماژول دو-حالته (shared) است:
// ثابت‌ها و توابع خالص (THEMES، DEFAULT_THEME_ID، THEME_IDS...) در مسیرهای
// سروری مثل app/api/*/theme-default هم قابل import هستند؛ هوک‌ها و اثرات
// DOM فقط در کامپوننت‌های «use client» فراخوانی می‌شوند (هر importer
// کلاینت خودش Directive دارد، پس مرز کلاینت حفظ می‌شود).
// FIX(v16): با «use client»، import این ماژول در Route Handler سروری
// client-reference می‌شد و DEFAULT_THEME_ID/THEME_IDS روی سرور undefined
// بود → API تم پیش‌فرض themeId برنمی‌گرداند.

/**
 * theme-registry — رجیستری «برترین تم‌های سال» (v74 / Theme System v2 — بازنویسی بصری کامل)
 *
 * v74 — ۱۰ پالت بازنویسی‌شدهٔ پریمیوم ۲۰۲۵ — روان‌شناسی رنگ × ترندهای پنتون/WGSN × مناسب
 * نرم‌افزار اجارهٔ تجهیزات: هر تم = یک پالت کامل ۴۱-متغیره (روشن/تاریک)
 * که «کل» برنامه را دگرگون می‌کند: پس‌زمینهٔ ته‌رنگ‌دار، کارت‌ها، سایدبار،
 * نمودارها، دکمه‌ها و رینگ فوکوس — نه فقط تعویض یک رنگ!
 *
 * تعریف رنگ‌ها فقط و فقط در app/globals.css است (بلوک‌های
 * [data-theme="x"] و .dark[data-theme="x"]). این فایل فقط متادیتا،
 * آیکون‌ست و سازوکار اعمال را نگه می‌دارد؛ پیش‌نمایش زندهٔ کارت‌ها
 * در ThemePicker و LandingThemeLauncher با ایزوله‌کردن data-theme روی
 * همان کارت انجام می‌شود — یعنی همیشه با رنگ واقعی تم، بدون تکرار داده.
 *
 * تم پیش‌فرض: «فیروزهٔ برند» (teal) — هویت رنتال با کهربای گرم
 * به‌عنوان اکسنت؛ طبق خواستهٔ مالک تم پیش‌فرض آبی/ایندیگو نیست.
 *
 * دسته‌بندی مود (THEME_CATEGORIES):
 * - flagship «برترین‌های سال»: teal (برند) + mocha (پنتون ۲۰۲۵)
 * - earth «گرم و زمینی»: copper · clay · olive
 * - minimal «خنک و مینیمال»: sage · graphite
 * - bold «جسورانه»: emerald · plum · ember
 *
 * سازوکار اعمال:
 * - انتخاب کاربر در localStorage (کلید hoosh_theme) ذخیره می‌شود.
 * - روی <html> ویژگی data-theme="{id}" نوشته می‌شود.
 * - حالت روشن/تاریک (class="dark" از next-themes) کاملاً جدا و
 *   مستقل از تم رنگی است.
 * - سازگاری با گذشته: شناسهٔ تم ذخیره‌شدهٔ قدیمی (v16/v17) با
 *   LEGACY_THEME_MIGRATION به نزدیک‌ترین تم v18 مهاجرت می‌کند؛
 *   نامشناخته‌ها → teal پیش‌فرض.
 *
 * آیکون‌ها:
 * - iconSet هر تم برای کلیدهای ماژول (dashboard، invoices، wallet و...)
 *   نام آیکون lucide مخصوص همان شخصیت تم را می‌دهد.
 * - useThemeIcon(moduleId, fallback) در سایدبار استفاده می‌شود.
 */

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import {
  // آیکون‌های مرتبط با زمینه — هر آیکون «دقیقاً» معرف همان بخش است
  // (داشبورد=صفحه‌داشبورد، فاکتور=رسید، انبار=بسته، خزانه=کیف پول و...)
  // سه واریانت مرتبط برای چرخش بین تم‌ها — بدون هیچ آیکون متفرقه‌ای.
  LayoutDashboard,
  Gauge,
  LayoutGrid,
  ReceiptText,
  FileText,
  ScrollText,
  Zap,
  FilePlus2,
  FileSignature,
  Package,
  Boxes,
  PackageSearch,
  Wallet,
  PiggyBank,
  Banknote,
  Users,
  UsersRound,
  Handshake,
  Sparkles,
  Brain,
  Bot,
  ShoppingCart,
  ScanLine,
  Store,
  BarChart3,
  ChartColumn,
  FileBarChart,
  UserPlus,
  Share2,
  Gift,
} from "lucide-react";

/* ============================================================
 * انواع داده
 * ============================================================ */

/**
 * دستهٔ مود تم (برای فیلتر انتخابگر تم)
 * v18: چهار دستهٔ گروه‌بندی جدید — flagship (برترین‌های سال)،
 * earth (گرم و زمینی)، minimal (خنک و مینیمال)، bold (جسورانه)؛
 * دسته‌های قدیمی فقط برای سازگاری نوعی نگه داشته شده‌اند.
 */
export type ThemeCategory =
  | "flagship"
  | "earth"
  | "minimal"
  | "bold"
  | "trending"
  | "trust"
  | "tech"
  | "premium"
  | "classic";

export interface AppTheme {
  id: string;
  /** نام فارسی تم */
  nameFa: string;
  /** یک‌خطی معرفی */
  tagline: string;
  /** توضیح روان‌شناسی رنگ — چرا این تم این حس را می‌دهد */
  psychology: string;
  /** دستهٔ مود */
  category: ThemeCategory;
  /** آیکون lucide هر ماژول بر اساس شخصیت تم */
  iconSet: Record<string, string>;
}

/** کلیدهای ماژول که آیکونشان با تم عوض می‌شود */
export type ThemeModuleId =
  | "dashboard"
  | "invoices"
  | "quick-invoice"
  | "inventory"
  | "wallet"
  | "crm"
  | "ai"
  | "pos"
  | "reports-builder"
  | "referral";

/** برچسب فارسی دسته‌ها — برای UI انتخابگر */
export const THEME_CATEGORIES: { id: ThemeCategory | "all"; label: string }[] = [
  { id: "all", label: "همهٔ تم‌ها" },
  { id: "flagship", label: "برترین‌های سال" },
  { id: "earth", label: "گرم و زمینی" },
  { id: "minimal", label: "خنک و مینیمال" },
  { id: "bold", label: "جسورانه" },
];

/* ============================================================
 * رجیستری «برترین تم‌های سال» (v18) — پالت‌ها در globals.css تعریف شده‌اند
 * ============================================================ */

export const THEMES: AppTheme[] = [
  {
    id: "teal",
    nameFa: "فیروزهٔ برند",
    tagline: "هویت رنتال — جوهرِ زمردی-فیروزه‌ای روی عاجِ ابریشمی + کهربای گرم (تم پیش‌فرض)",
    psychology:
      "فیروزهٔ عمیق، پیوندِ آرامشِ سبز و اعتمادِ آبی است؛ نماد شفافیت، تعادل و اطمینان مالی — و در فرهنگ ایرانی، نشانهٔ خوش‌یمنی و کمال. پالت پریمیوم ۲۰۲۵ این تم، زمینهٔ عاجیِ ابریشمی، دکمه‌های جواهریِ زمردی با گرادیانِ سه‌لایه و کهربایِ گرمِ برند را چنان کنار هم می‌چیند که مشتری حس کند «همه‌چیز دقیقاً زیر کنترل است». حالت تاریک آن، شبِ زمردِ لوکس با عمقِ چندلایه و درخششِ نئونیِ ملایم است.",
    category: "flagship",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "FileText",
      "quick-invoice": "FilePlus2",
      "inventory": "Boxes",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Brain",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "Share2",
    },
  },
  {
    id: "mocha",
    nameFa: "مُخمل موکا",
    tagline: "اسپرسوی مخملی + کاراملِ طلایی — گرمیِ لوکسِ شکلاتی برای ساعت‌ها کارِ راحت",
    psychology:
      "شکلاتِ تلخ و کفِ لاته، میراثِ رنگِ سالِ ۲۰۲۵ پنتون (Mocha Mousse) است؛ روان‌شناسی رنگ آن را با اصالت، پختگی و لذتِ آرامِ لوکس پیوند می‌زند. هالهٔ کاراملِ طلایی، تداعی‌کنندهٔ ثروتِ آرام و میزبانیِ گرم است و حالت تاریک «اسپرسوی نیمه‌شب» با مشکیِ شکلاتی و برقِ کارامل، حسِ یک کافهٔ خصوصیِ مجلل را می‌سازد — انتخاب برندهای صمیمی که در عین‌حال ممتاز دیده می‌شوند.",
    category: "flagship",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Package",
      "wallet": "PiggyBank",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "BarChart3",
      "referral": "Gift",
    },
  },
  {
    id: "copper",
    nameFa: "مسِ زنگاری",
    tagline: "مسِ اکسیدشده + زنگارِ فیروزه‌ای + برنزِ براق — صنعتِ اصیل با درخششِ هنریِ فلز",
    psychology:
      "مسِ کوره‌دار و پاتینایِ زنگار، رنگِ فلزِ واقعی و کارگاه‌هایِ پُرکار است؛ پختگی، صنعت و دوام را القا می‌کند — هم‌خانوادهٔ تجهیزاتی که اجاره می‌دهید. درخششِ فیروزه‌ایِ زنگار (وردیگریس) مثل نفسِ تازه روی فلزِ کهنه، تازگی و اصالتِ زمان‌سنجی‌شده را به پالت می‌آورد و برنزِ براق، حسِ ابزارِ حرفه‌ایِ گران‌قیمت می‌دهد. حالت تاریک «شبِ زنگار» با مشکیِ مسی و مسِ گداختهٔ تابان، صنعتی و باشکوه است.",
    category: "earth",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "Package",
      "wallet": "Banknote",
      "crm": "Users",
      "ai": "Sparkles",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "clay",
    nameFa: "تراکوتای کویر",
    tagline: "تراکوتای پخته + رزِ غبارآلود + مرجانیِ غروب — گرمای کویر و دستِ صنعتگر",
    psychology:
      "خاکِ رسِ پخته، رنگِ کورهٔ سفال و دستِ صنعتگر است؛ اصالت، صداقتِ زمینی و گرمایِ انسانی دارد. رزِ غبارآلود، لطافتِ صحرا را به پالت می‌دهد و مرجانیِ غروب — درخششِ اصلیِ تم — انرژیِ آخرینِ نورِ آفتاب رویِ کوه‌های رُس را می‌آورد. حالت تاریک «گرگ‌ومیشِ کویر» با ته‌رنگِ رُسیِ گرم، همان گرمی را در سکوتِ شب نگه می‌دارد؛ برای برندهایی که می‌خواهند دوستِ قابل‌اعتمادِ زمینی باشند، نه شرکتِ سرد و دور.",
    category: "earth",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "PiggyBank",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "olive",
    nameFa: "زیتونِ برداشت",
    tagline: "زیتونِ عمیق + طلای برداشت + مهِ سیرِشمری — طبیعتِ پُربار و تمرکزِ آرام",
    psychology:
      "سبزِ زیتونیِ عمیق، رنگِ باغ‌هایِ پُربار و سبکِ زندگیِ آهسته است؛ پایداری، امنیت و کمترین خستگیِ چشم را در کارِ طولانی می‌آورد. طلایِ برداشت، پاداشِ فصل و فراوانی را تداعی می‌کند و مهِ سیرِشمری، نفسِ خنکِ صبحِ باغ است. حالت تاریک «بیشهٔ نیمه‌شب» با مشکیِ زیتونی و ماهِ طلایی، آرامشِ یک شبِ تابستانیِ بی‌مگس و پُرستاره را می‌سازد — انتخاب تیم‌هایی که ساعت‌ها پشتِ صفحه‌اند.",
    category: "earth",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Banknote",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "sage",
    nameFa: "مریم‌گلیِ یخی",
    tagline: "مریم‌گلیِ قطبی + نعنای شبرنگ + نقره — خلوتِ اسکاندیناوییِ خنک، دقیق و خالص",
    psychology:
      "مریم‌گلیِ یخی، ترجمهٔ ایرانیِ طراحیِ اسکاندیناویی است؛ سبزِ خاکستریِ سرد و کم‌گوی، نظم، دقت و خلوت می‌بخشد و چشم را در کارِ دقیقِ داده‌محور کمترین خستگی می‌دهد. نعنایِ شبرنگ، شفافیتِ هوایِ شمال و نقره، تمیزیِ فلزِ جراحی را می‌آورد. حالت تاریک «شب‌قطبیِ نعنایی» با شفقِ شیشه‌ایِ روشن، سرد اما مهربان است؛ برای ذهن‌هایی که سادگی یعنی آرامش.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "UsersRound",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "BarChart3",
      "referral": "UserPlus",
    },
  },
  {
    id: "graphite",
    nameFa: "گرافیتیِ ولت",
    tagline: "کربنِ مهندسی + لایمِ الکتریکی — تمرکزِ مطلق با جرقهٔ خلاقیت",
    psychology:
      "کربنِ خنثی و بی‌حاشیه، زبانِ مشترکِ ابزارهایِ حرفه‌ایِ مدرن (Linear، Vercel) است: هیچِ رنگِ اضافه‌ای ذهنِ تحلیل‌گر را منحرف نمی‌کند و داده، قهرمانِ صفحه می‌ماند. لایمِ الکتریکی مثلِ قوسِ جرقه در اتاقِ تاریک، دقیقاً فقط همان‌جا که مهم است می‌درخشد — سرعت، دقت و لحظهٔ درست. حالت تاریک «آزمایشگاهِ کربنی» با مشکیِ عمیق و لایمِ جرقه‌ای، محبوب‌ترینِ پالتِ تیم‌هایِ سرعتِ بالا و مهندسی است.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "emerald",
    nameFa: "زمردِ سلطنتی",
    tagline: "زمردِ بارانی + ورقِ طلا — لوکسِ جواهری، رشد، پایداری و فراوانی",
    psychology:
      "زمردِ عمیقِ جواهری، رنگِ رشد و فراوانی است؛ همان حس‌وحالِ بانک‌هایِ سبز، برندهایِ مسئولیت‌پذیر و جواهراتِ سلطنتی. ورقِ طلا، موفقیت و ارزش‌آفرینی را با وقارِ جشنِ می‌آورد و گرادیانِ زمردیِ سه‌لایه، عمقِ جنگلِ بارانیِ استوایی را به دکمه‌ها می‌دهد. حالت تاریک «شبِ جنگلِ زمرد» با مشکیِ یشمی و شفقِ طلایی، تجربه‌ای شبیهِ تاج‌وتختِ جنگلِ سحرآمیز می‌سازد؛ برای برندهایی که می‌خواهند هم سبز بمانند و هم شاهانه.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "PiggyBank",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "plum",
    nameFa: "آلوی دودی",
    tagline: "آلوی دودی + مووِ شیشه‌ای + رزِ عتیقه — خلاقیتِ بالغ و اصالتِ کم‌یاب",
    psychology:
      "آلویِ دودی، روایتِ بالغِ بنفش است؛ میراثِ رنگِ دانش و دربار، اما بدونِ جلوه‌هایِ نمایشی — خلاقیت، تشخیص و اشرافِ بالغ. مووِ شیشه‌ای، لطافتِ مهِ صبحگاهی و رزِ عتیقه، وقارِ عتیقه‌هایِ خانوادگی را به پالت می‌دهد. حالت تاریک «مخملِ بنفش‌شب» با مشکیِ بادمجانی و برقِ رز، مثلِ مخملِ ارغوانیِ یک سالنِ اپرایِ خصوصی است؛ انتخاب برندهایی که می‌خواهند متفاوت، خاص و به‌یادماندنی دیده شوند.",
    category: "bold",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "Package",
      "wallet": "Banknote",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "BarChart3",
      "referral": "UserPlus",
    },
  },
  {
    id: "ember",
    nameFa: "کهربای گداخته",
    tagline: "کهربای مذاب + سرخِ آتشفشان + زغالِ گرم — انرژیِ تصمیم، شوق و جسارتِ آتش",
    psychology:
      "کهربایِ مذاب رویِ زغالِ گرم، حرارتِ تصمیم‌گیری و شوقِ پیشرفت است؛ پالتِ محبوبِ ابزارهایِ DevOps و تیم‌هایِ سرعتِ بالا. سرخِ آتشفشان، جسارتِ لحظهٔ عمل را می‌آورد و زمینهٔ کرمِ گرمِ آتش‌خانه در حالتِ روشن، گرمایِ انسانی نگه می‌دارد تا جسارت، هراس‌آلود نشود. حالت تاریک «شیشهٔ آتشفشانی» با مشکیِ گدازه و رگه‌هایِ کهربایِ تابان، مثلِ خیزشِ یک آتشفشانِ خفته در شب است — پرانرژی‌ترین تمِ مجموعه.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  /* ═══ v77 — ۶ تم پریمیوم جدید (درخواست مالک: جذاب‌تر و مدرن‌تر) ═══ */
  {
    id: "aurora",
    nameFa: "شفق قطبی",
    tagline: "زمردِ یخی + درخششِ سرخابیِ قطبی — حسِ آینده، شگفتی و نوآوریِ بی‌مرز",
    psychology:
      "شفقِ قطبی، تماشای حیرتِ طبیعت در شب‌های قطبی است — سبزِ زمردیِ درخشان با رگه‌های سرخابی، حسِ تازگی، آینده‌نگری و «چیزی فراتر از معمول» می‌دهد. پالتِ محبوبِ استارتاپ‌هایِ هوش مصنوعی و پلتفرم‌هایِ نسلِ جدید. حالت تاریک «شبِ قطبیِ نئون» با هالهٔ دو رنگ سبز-سرخابی روی مشکیِ یخی، خیره‌کننده‌ترین تمِ مجموعه است.",
    category: "trending",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "Package",
      "wallet": "PiggyBank",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "ScanLine",
      "reports-builder": "BarChart3",
      "referral": "Share2",
    },
  },
  {
    id: "gold-noir",
    nameFa: "طلای سیاه",
    tagline: "ابسیدینِ لاکی + طلایِ مذاب — لوکسِ مطلق، اعتبار و منشِ سلطنتی",
    psychology:
      "طلایِ مذاب رویِ مشکیِ ابسیدین، زبانِ برندهایِ لوکس است — حسِ ارزش، دوام و منشِ «پریمیوم». برای کسب‌وکارهایی که می‌خواهند مشتری حس کند با یک ابزارِ درجه‌یک طرف است. حالت تاریک با رگه‌های طلایِ درخشان رویِ مشکیِ عمیق، مثلِ ساعتِ گران‌قیمت رویِ مچِ مدیرعامل است.",
    category: "premium",
    iconSet: {
      "dashboard": "LayoutDashboard",
      "invoices": "ScrollText",
      "quick-invoice": "FilePlus2",
      "inventory": "PackageSearch",
      "wallet": "Banknote",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ScanLine",
      "reports-builder": "FileBarChart",
      "referral": "Gift",
    },
  },
  {
    id: "coral",
    nameFa: "مرجان غروب",
    tagline: "مرجانیِ زنده + طلاییِ ساحل — گرمی، شوری و انرژیِ مثبتِ ساحل",
    psychology:
      "غروبِ ساحل با مرجانیِ زنده و طلاییِ گرم، پالتِ برندهایِ جوان و خلاق است — حسِ دوست‌داشتنی بودن، نزدیکی و انرژیِ مثبت بدونِ جدیتِ خشک. برای تیم‌هایی که می‌خواهند کار با نرم‌افزار «لذت‌بخش» باشد. حالت تاریک «شبِ ساحلِ سرخ» با نئونِ مرجانی، شور و هیجانِ شب‌های جنوب را می‌آورد.",
    category: "trending",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ReceiptText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Wallet",
      "crm": "UsersRound",
      "ai": "Bot",
      "pos": "ShoppingCart",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "mint",
    nameFa: "نعنای یخی",
    tagline: "برفِ سبز + نعنایِ فلورسنت — تازگی، آرامش و وضوحِ یخ‌زده",
    psychology:
      "نعنایِ یخی، خنکیِ صبحِ بهاری است — وضوح، تازگی و آرامشِ بدونِ خستگیِ چشم؛ پالتِ محبوبِ ابزارهایِ سلامت و بهره‌وری. کنتراستِ بالا در هر دو حالت، خواناییِ حداکثری می‌دهد. حالت تاریک «شبچرایِ یخی» با سبزِ فلورسنتِ شمالی، مدرنِ و آرام است.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "FilePlus2",
      "inventory": "Package",
      "wallet": "PiggyBank",
      "crm": "Users",
      "ai": "Brain",
      "pos": "ScanLine",
      "reports-builder": "BarChart3",
      "referral": "Share2",
    },
  },
  {
    id: "wine",
    nameFa: "شراب سرخ",
    tagline: "شرابِ بوردا + رزگلد — عمق، اشتیاق و اصالتِ سلطنتی",
    psychology:
      "سرخِ شرابی، رنگِ عمق و اصالت است — پختگی، اعتماد و لوکسِ کلاسیک؛ محبوبِ برندهایِ مد و شراب‌هایِ معتبر. رزگلد گرما و زنانگیِ ظریف اضافه می‌کند. حالت تاریک «شبِ شراب» با سرخِ مخملیِ درخشان روی مشکیِ بوردا، باشکوه‌ترین تمِ دستهٔ جسورانه است.",
    category: "bold",
    iconSet: {
      "dashboard": "LayoutDashboard",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Boxes",
      "wallet": "Banknote",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "FileBarChart",
      "referral": "Gift",
    },
  },
  {
    id: "desert",
    nameFa: "کویر شنی",
    tagline: "برنزِ گداخته + نخلِ فسفری — اصالتِ ایرانی، گرمایِ کویر و امیدِ واحه",
    psychology:
      "کویر، هویتِ ایرانیِ ماست — شنیِ گرم و برنزِ گداخته، اصالت و صلابتِ زمینِ آشناست؛ سبزِ نخل، امیدِ واحه و رونق است. برای کسب‌وکارهایی که می‌خواهند «ایرانیِ مدرن» باشند. حالت تاریک «شبِ کویر» با برنزِ درخشان روی مشکیِ صحرا و ستاره‌هایِ فسفری، خاص‌ترین تمِ مجموعه است.",
    category: "earth",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
  {
    id: "galaxy",
    nameFa: "کهکشانِ بنفش",
    tagline: "یاسِ کیهانی + سرخابیِ شفق — جسارتِ مدرنِ ۲۰۲۶ با درخششِ سحابی",
    psychology:
      "بنفش، رنگِ خلاقیت، آینده‌نگری و برندهایِ جسورِ دیجیتال است (Twitch، Figma، Instagram). ترکیبِ یاسِ کهکشانی با شفقِ سرخابی، حسِ سفرِ میانِ ستاره‌ها و نوآوریِ بی‌مرز می‌دهد. حالت تاریک «شبِ کهکشان» با مشکیِ بنفشِ عمیق و درخششِ نئونیِ سحابی‌ها، جذاب‌ترینِ تجربهٔ شب را می‌سازد؛ برای تیم‌هایی که می‌خواهند متفاوت، خلاق و آینده‌مند دیده شوند.",
    category: "flagship",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "Package",
      "wallet": "PiggyBank",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ShoppingCart",
      "reports-builder": "BarChart3",
      "referral": "Gift",
    },
  },
  {
    id: "sunset",
    nameFa: "غروبِ نئون",
    tagline: "مرجانیِ زنده + سرخابیِ غروب + طلاییِ افق — انرژیِ گرم و اشتیاقِ لحظهٔ طلایی",
    psychology:
      "گرادیانِ غروب، محبوب‌ترینِ گرادیان‌هایِ ۲۰۲۵-۲۰۲۶ در برندهایِ جوانِ جهانی است؛ مرجانیِ زنده، انرژی و صمیمیت می‌دهد و سرخابیِ عمیق، عمقِ احساس و وفاداری. حالت تاریک «شبِ غروبِ داغ» با مشکیِ شرابی و مرجانیِ نئون، پُرانرژی‌ترینِ پالتِ شبانه است؛ برای برندهایی که می‌خواهند مشتری‌شان را هیجان‌زده کنند.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ReceiptText",
      "quick-invoice": "FilePlus2",
      "inventory": "Boxes",
      "wallet": "Banknote",
      "crm": "UsersRound",
      "ai": "Brain",
      "pos": "Store",
      "reports-builder": "FileBarChart",
      "referral": "Share2",
    },
  },
  {
    id: "ruby",
    nameFa: "یاقوتِ سلطنتی",
    tagline: "یاقوتِ عمیق + رزگلد — عشقِ لوکس، قدرتِ مخملی و جشنِ موفقیت",
    psychology:
      "یاقوتِ سرخ، رنگِ قدرت، اشتیاق و مهمان‌نوازیِ سلطنتی است؛ در فرهنگِ ایرانی، سرخِ عمیق رنگِ جشن و برکت است. رزگلدِ گرم، لوکسِ مدرنِ جواهراتِ معاصر را می‌آورد. حالت تاریک «شبِ یاقوت» با مشکیِ گلابی و یاقوتِ تابان، باشکوه‌ترینِ پالتِ شبِ مجموعه است؛ برای برندهایی که می‌خواهند گرم، قوی و به‌یادماندنی باشند.",
    category: "bold",
    iconSet: {
      "dashboard": "Gauge",
      "invoices": "ScrollText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "PiggyBank",
      "crm": "Handshake",
      "ai": "Sparkles",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "Gift",
    },
  },
  {
    id: "citrus",
    nameFa: "مرکباتِ انرژی",
    tagline: "لیمویِ تازه + برگِ عمیق + خورشیدِ زرد — سرزندگیِ باغِ مرکبات و رشدِ سبز",
    psychology:
      "سبز-لیمویی، رنگِ رشد، تازگی و جوانی است؛ نفسِ عمیقِ باغِ مرکباتِ شمال. برگِ عمیق، تعادل و پختگی می‌دهد و زردِ خورشیدی، انرژیِ صبحِ برداشت را می‌آورد. حالت تاریک «شبِ باغِ مرکبات» با مشکیِ سبز و لیمویِ فلورسنت، خاص‌ترینِ تجربهٔ شبِ سبز است؛ برای تیم‌هایی پرانرژی که رشدِ سبز می‌سازند.",
    category: "bold",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "UsersRound",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "BarChart3",
      "referral": "UserPlus",
    },
  },
  {
    id: "frost",
    nameFa: "شیشهٔ یخی",
    tagline: "فیروزهٔ یخی + برفِ سبزآبی + نقرهٔ سرد — خلوصِ شیشه‌ایِ اسپا و تمرکزِ قطبی",
    psychology:
      "فیروزهٔ یخی، سردترین و خالص‌ترینِ خانوادهٔ برندِ ماست؛ مثلِ آبِ رودخانهٔ کوهستانی، شفافیتِ کامل و اعتمادِ سرد را القا می‌کند. نقرهٔ سرد و برفِ سبزآبی، تمیزیِ مرطوبِ اسپای لوکس را می‌آورند. حالت تاریک «شبِ یخِ قطبی» با مشکیِ سبزآبی و فیروزهٔ شیشه‌ای، آرامشِ قطبیِ مینیمال است؛ برای ذهن‌هایی که تمرکز، یعنی همه‌چیز.",
    category: "minimal",
    iconSet: {
      "dashboard": "LayoutGrid",
      "invoices": "FileText",
      "quick-invoice": "Zap",
      "inventory": "PackageSearch",
      "wallet": "Wallet",
      "crm": "Users",
      "ai": "Bot",
      "pos": "ScanLine",
      "reports-builder": "ChartColumn",
      "referral": "UserPlus",
    },
  },
];

/** شناسهٔ تم پیش‌فرض — «فیروزهٔ برند» هویت رنتال (teal) */
export const DEFAULT_THEME_ID = "teal";

/**
 * مهاجرت تم‌های حذف‌شده → نزدیک‌ترین تم v18 (تا کاربرانِ قدیمی روی پالت
 * بی‌آنکه بخواهند عوض نشوند). نسل v17: forest/plum/terracotta/graphite/
 * rosewood/cypress/copper/nordic/obsidian؛ نسل v16: peach/lavender/...
 * (شناسه‌های mocha و emerald اكنون تم واقعی‌اند و از نقشه حذف شدند.)
 */
export const LEGACY_THEME_MIGRATION: Record<string, string> = {
  // v17 → v18
  forest: "emerald",
  terracotta: "clay",
  rosewood: "clay",
  cypress: "olive",
  nordic: "sage",
  obsidian: "ember",
  // v16 → v18
  peach: "plum",
  lavender: "plum",
  magenta: "plum",
  aurora: "emerald",
  coral: "clay",
  sandstone: "olive",
  midnight: "ember",
};

/** کلید localStorage */
export const THEME_STORAGE_KEY = "hoosh_theme";

/** رویداد سفارشی تغییر تم (برای همگام‌سازی چند نمونه از هوک) */
const THEME_CHANGE_EVENT = "hoosh-theme-change";

export const THEME_IDS = THEMES.map((t) => t.id);

/* ============================================================
 * نقشهٔ نام آیکون → کامپوننت lucide (tree-shakeable)
 * ============================================================ */

export const THEME_ICON_COMPONENTS: Record<string, LucideIcon> = {
  // سه‌گانه‌های مرتبط با زمینه (هر ماژول سه واریانت دقیق دارد)
  LayoutDashboard,
  Gauge,
  LayoutGrid,
  ReceiptText,
  FileText,
  ScrollText,
  Zap,
  FilePlus2,
  FileSignature,
  Package,
  Boxes,
  PackageSearch,
  Wallet,
  PiggyBank,
  Banknote,
  Users,
  UsersRound,
  Handshake,
  Sparkles,
  Brain,
  Bot,
  ShoppingCart,
  ScanLine,
  Store,
  BarChart3,
  ChartColumn,
  FileBarChart,
  UserPlus,
  Share2,
  Gift,
};

/* ============================================================
 * توابع خالص
 * ============================================================ */

export function getTheme(id: string | null | undefined): AppTheme {
  const found = THEMES.find((t) => t.id === id);
  return found ?? THEMES[0]; // fallback = teal (اولین تم = پیش‌فرض)
}

/** آیکون ماژول برای تم مشخص — با fallback */
export function getThemeIcon(
  themeId: string | null | undefined,
  moduleId: string,
  fallback: LucideIcon
): LucideIcon {
  const name = getThemeIconName(themeId, moduleId, "");
  const component = name ? THEME_ICON_COMPONENTS[name] : undefined;
  return component ?? fallback;
}

/** نام آیکون (رشته‌ای) ماژول برای تم مشخص — با fallback رشته‌ای */
export function getThemeIconName(
  themeId: string | null | undefined,
  moduleId: string,
  fallback: string
): string {
  const theme = getTheme(themeId);
  return theme.iconSet[moduleId] ?? fallback;
}

/* ============================================================
 * اعمال تم روی DOM + localStorage
 * ============================================================ */

export function applyThemeToDom(id: string | null | undefined) {
  if (typeof document === "undefined") return;
  // v60: تم سفارشی (custom-*) مستقیم اعمال می‌شود — CSS آن در root layout تزریق شده
  if (typeof id === "string" && /^custom-[a-z0-9-]{1,40}$/.test(id)) {
    document.documentElement.dataset.theme = id;
    return;
  }
  const theme = getTheme(id);
  document.documentElement.dataset.theme = theme.id;
}

export function getStoredThemeId(): string {
  if (typeof window === "undefined") return DEFAULT_THEME_ID;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (value && THEME_IDS.includes(value)) return value;
    // v60: تم سفارشی مدیر — معتبر و قابل بازیابی
    if (value && /^custom-[a-z0-9-]{1,40}$/.test(value)) return value;
    // تم قدیمی v16/v17 → نزدیک‌ترین تم v18 (مهاجرت بی‌صدا)
    if (value && LEGACY_THEME_MIGRATION[value]) {
      const migrated = LEGACY_THEME_MIGRATION[value];
      window.localStorage.setItem(THEME_STORAGE_KEY, migrated);
      return migrated;
    }
  } catch {
    /* private mode */
  }
  return DEFAULT_THEME_ID;
}

/** نام مستعار قدیمی برای سازگاری داخلی */
export const readStoredThemeId = getStoredThemeId;

export function storeThemeId(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
    // انتخاب صریح کاربر — مهاجرت خودکار دیگر اجرا نمی‌شود
    window.localStorage.setItem("hoosh_theme_explicit", "1");
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new CustomEvent<string>(THEME_CHANGE_EVENT, { detail: id }));
}

/* اعمال اولیه هنگام import ماژول در مرورگر (الگوی settings-dialog)
   — تم پیش از paint روی <html> می‌نشیند */
if (typeof window !== "undefined") {
  applyThemeToDom(getStoredThemeId());
}

/* ============================================================
 * هوک‌های کلاینت
 * ============================================================ */

/**
 * useAppTheme — خواندن/نوشتن تم انتخاب‌شده.
 * تغییر تم بلافاصله روی document اعمال و در localStorage ذخیره می‌شود
 * و همهٔ نمونه‌های دیگر هوک (و تب‌های دیگر) همگام می‌شوند.
 */
export function useAppTheme() {
  const [themeId, setThemeId] = React.useState<string>(DEFAULT_THEME_ID);

  React.useEffect(() => {
    const stored = getStoredThemeId();
    setThemeId(stored);
    applyThemeToDom(stored);

    const sync = (nextId: string | null | undefined) => {
      // v60: تم سفارشی مدیر — مستقیم اعمال (CSS در root layout تزریق شده)
      const raw = nextId ?? getStoredThemeId();
      if (/^custom-[a-z0-9-]{1,40}$/.test(raw)) {
        setThemeId(raw);
        applyThemeToDom(raw);
        return;
      }
      const theme = getTheme(raw);
      setThemeId(theme.id);
      applyThemeToDom(theme.id);
    };

    const onCustomChange = (event: Event) => {
      sync((event as CustomEvent<string>).detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync(getStoredThemeId());
    };

    window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setAppTheme = React.useCallback((id: string) => {
    // v60: تم سفارشی مدیر — مستقیم ذخیره/اعمال
    if (/^custom-[a-z0-9-]{1,40}$/.test(id)) {
      storeThemeId(id);
      setThemeId(id);
      applyThemeToDom(id);
      return;
    }
    const theme = getTheme(id);
    storeThemeId(theme.id);
    setThemeId(theme.id);
    applyThemeToDom(theme.id);
  }, []);

  return {
    themeId,
    theme: getTheme(themeId),
    setAppTheme,
    isDefault: themeId === DEFAULT_THEME_ID,
  };
}

/**
 * useThemeIcon — آیکون ماژول مطابق تم فعال.
 * نمونه: const WalletIcon = useThemeIcon("wallet", Wallet);
 */
export function useThemeIcon(moduleId: string, fallback: LucideIcon): LucideIcon {
  const { themeId } = useAppTheme();
  return React.useMemo(
    () => getThemeIcon(themeId, moduleId, fallback),
    [themeId, moduleId, fallback]
  );
}

/* ============================================================
 * v16 — تم پیش‌فرض پلتفرم (کنترل سوپرادمین)
 * ============================================================
 * applyPlatformTheme: اعمال تمِ انتخاب‌شدهٔ سوپرادمین برای کاربرِ بدونِ
 * انتخاب شخصی. برخلاف setAppTheme، پرچم «انتخاب صریح کاربر» را نمی‌نویسد
 * تا بعدها اگر کاربر شخصاً تمی برگزید، اولویتش محفوظ بماند.
 * شناسهٔ قدیمی/نامعتبر به‌صورت خودکار به تم پیش‌فرض برمی‌گردد (getTheme → teal).
 */
export function applyPlatformTheme(id: string): void {
  if (typeof window === "undefined") return;
  const theme = getTheme(id);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    /* private mode */
  }
  applyThemeToDom(theme.id);
  window.dispatchEvent(new CustomEvent<string>(THEME_CHANGE_EVENT, { detail: theme.id }));
}

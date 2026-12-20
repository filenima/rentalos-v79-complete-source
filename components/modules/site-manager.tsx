"use client";

/**
 * SiteManager — مدیریت سایت از پنل کاربر (درخواست مالک):
 *  ۱. پس‌زمینهٔ هیرو — تصویر ثابت / ویدیو / اسلایدر تصویر / اسلایدر ویدیو
 *  ۲. پیش‌نمایش لینک (OG) — عنوان، توضیح و تصویری که هنگام اشتراک‌گذاری
 *     لینک در واتساپ/تلگرام/ایینستاگرام نمایش داده می‌شود + متا و سئوی پایه
 *
 * APIها (احراز هویت کاربر):
 *  - GET/POST  /api/site/hero-media
 *  - GET/PATCH /api/site/seo
 */

import * as React from "react";
import {
  ImageIcon,
  Film,
  Layers,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  RefreshCw,
  Save,
  Eye,
  Globe,
  Search,
  ExternalLink,
  Monitor,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { authFetch } from "@/lib/auth-fetch";

// ─── انواع ───

type HeroMode = "none" | "image" | "video" | "slider" | "videoSlider";

interface HeroItem {
  url: string;
  posterUrl?: string;
  alt?: string;
}

interface HeroCfg {
  mode: HeroMode;
  items: HeroItem[];
  overlayOpacity: number;
  intervalSec: number;
  transitionSec: number;
  muted: boolean;
  loop: boolean;
}

interface SeoCfg {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  social: { twitter: string; linkedin: string; instagram: string; telegram: string };
}

const MODES: { value: HeroMode; label: string; desc: string; icon: typeof ImageIcon }[] = [
  { value: "none", label: "بدون پس‌زمینه", desc: "هیروی گرافیکی پیش‌فرض سایت", icon: Globe },
  { value: "image", label: "تصویر ثابت", desc: "یک تصویر تمام‌صفحه", icon: ImageIcon },
  { value: "video", label: "ویدیو", desc: "یک ویدیوی پس‌زمینه", icon: Film },
  { value: "slider", label: "اسلایدر تصویر", desc: "چند تصویر با کراس‌فید", icon: Layers },
  { value: "videoSlider", label: "اسلایدر ویدیو", desc: "چند ویدیوی پشت‌سرهم", icon: Film },
];

export function SiteManager() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState("hero");

  // ─── هیرو ───
  const [hero, setHero] = React.useState<HeroCfg>({
    mode: "none",
    items: [],
    overlayOpacity: 0.55,
    intervalSec: 6,
    transitionSec: 0.8,
    muted: true,
    loop: true,
  });
  const [heroLoading, setHeroLoading] = React.useState(true);
  const [heroSaving, setHeroSaving] = React.useState(false);

  // ─── سئو ───
  const [seo, setSeo] = React.useState<SeoCfg>({
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    twitterCard: "summary_large_image",
    social: { twitter: "", linkedin: "", instagram: "", telegram: "" },
  });
  const [seoLoading, setSeoLoading] = React.useState(true);
  const [seoSaving, setSeoSaving] = React.useState(false);

  // بارگذاری
  React.useEffect(() => {
    (async () => {
      try {
        const res = await authFetch("/api/site/hero-media", { cache: "no-store" });
        const json = await res.json();
        if (json.success) {
          setHero({
            mode: json.data.mode || "none",
            items: Array.isArray(json.data.items) ? json.data.items : [],
            overlayOpacity: json.data.overlayOpacity ?? 0.55,
            intervalSec: json.data.intervalSec ?? 6,
            transitionSec: json.data.transitionSec ?? 0.8,
            muted: json.data.muted ?? true,
            loop: json.data.loop ?? true,
          });
        }
      } catch {
        /* پیش‌فرض */
      } finally {
        setHeroLoading(false);
      }
    })();
  }, []);

  React.useEffect(() => {
    (async () => {
      try {
        const res = await authFetch("/api/site/seo", { cache: "no-store" });
        const json = await res.json();
        if (json.success) {
          const d = json.data;
          setSeo({
            metaTitle: d.metaTitle || "",
            metaDescription: d.metaDescription || "",
            metaKeywords: d.metaKeywords || "",
            ogTitle: d.ogTitle || "",
            ogDescription: d.ogDescription || "",
            ogImage: d.ogImage || "",
            twitterCard: d.twitterCard || "summary_large_image",
            social: d.social || { twitter: "", linkedin: "", instagram: "", telegram: "" },
          });
        }
      } catch {
        /* پیش‌فرض */
      } finally {
        setSeoLoading(false);
      }
    })();
  }, []);

  // ─── ذخیره هیرو ───
  const saveHero = async () => {
    // اعتبارسنجی
    if (hero.mode !== "none" && hero.items.length === 0) {
      toast({ title: "حداقل یک رسانه لازم است", description: "آدرس تصویر یا ویدیو اضافه کنید.", variant: "destructive" });
      return;
    }
    if (hero.mode === "image" && hero.items.length > 1) {
      toast({ title: "حالت «تصویر ثابت» فقط یک تصویر استفاده می‌کند", description: "برای چند تصویر، حالت «اسلایدر» را انتخاب کنید." });
    }
    setHeroSaving(true);
    try {
      const res = await authFetch("/api/site/hero-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hero),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: "پس‌زمینهٔ هیرو ذخیره شد", description: "تا چند دقیقه دیگر در صفحهٔ اصلی نمایش داده می‌شود." });
      } else {
        toast({ title: "ذخیره ناموفق", description: json.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "ذخیره ناموفق", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setHeroSaving(false);
    }
  };

  // ─── ذخیره سئو ───
  const saveSeo = async () => {
    setSeoSaving(true);
    try {
      const res = await authFetch("/api/site/seo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(seo),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: "تنظیمات سئو ذخیره شد" });
      } else {
        toast({ title: "ذخیره ناموفق", description: json.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "ذخیره ناموفق", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setSeoSaving(false);
    }
  };

  const updateItem = (i: number, patch: Partial<HeroItem>) => {
    setHero((h) => ({
      ...h,
      items: h.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)),
    }));
  };

  if (heroLoading || seoLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="hero" className="gap-1.5">
            <ImageIcon className="h-4 w-4" /> پس‌زمینهٔ هیرو
          </TabsTrigger>
          <TabsTrigger value="seo" className="gap-1.5">
            <Search className="h-4 w-4" /> سئو و پیش‌نمایش لینک
          </TabsTrigger>
        </TabsList>

        {/* ═══ تب هیرو ═══ */}
        <TabsContent value="hero" className="space-y-4 mt-4">
          {/* انتخاب حالت */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-3 font-semibold text-sm">
              <Sparkles className="h-4 w-4 text-primary" />
              حالت پس‌زمینهٔ بخش اصلی سایت (هیرو)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setHero((h) => ({ ...h, mode: m.value }))}
                  className={`rounded-xl border p-3 text-center transition-all hover:border-primary/50 ${
                    hero.mode === m.value
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border bg-muted/20"
                  }`}
                >
                  <m.icon className={`h-5 w-5 mx-auto mb-1.5 ${hero.mode === m.value ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="text-xs font-medium">{m.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{m.desc}</div>
                </button>
              ))}
            </div>
          </Card>

          {/* آیتم‌های رسانه */}
          {hero.mode !== "none" && (
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-sm">
                  رسانه‌ها {hero.mode === "image" || hero.mode === "video" ? "(یک مورد)" : `(حداکثر ۸ مورد — الان: ${hero.items.length})`}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  disabled={hero.items.length >= 8 || ((hero.mode === "image" || hero.mode === "video") && hero.items.length >= 1)}
                  onClick={() =>
                    setHero((h) => ({ ...h, items: [...h.items, { url: "" }] }))
                  }
                >
                  <Plus className="h-4 w-4" /> افزودن
                </Button>
              </div>

              {hero.items.length === 0 && (
                <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  هنوز رسانه‌ای اضافه نشده — با دکمهٔ «افزودن» آدرس تصویر/ویدیو را وارد کنید.
                  <div className="mt-2 text-xs">
                    تصاویر آماده: <code dir="ltr">/images/hero-bg-main.webp</code> ، <code dir="ltr">/images/hero-bg-2.webp</code> ، <code dir="ltr">/images/hero-bg-3.webp</code>
                  </div>
                </div>
              )}

              {hero.items.map((item, i) => (
                <div key={i} className="rounded-xl border p-3 space-y-2.5 bg-muted/10">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">رسانهٔ {i + 1}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => setHero((h) => ({ ...h, items: h.items.filter((_, idx) => idx !== i) }))}
                      aria-label="حذف"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[110px_1fr] gap-3">
                    <div className="h-[62px] rounded-lg border bg-muted/40 overflow-hidden flex items-center justify-center">
                      {item.url && (item.url.match(/\.(webp|jpe?g|png|avif|gif)$/i) || hero.mode === "slider" || hero.mode === "image") && !item.url.match(/\.(mp4|webm|mov)$/i) ? (
                        <img src={item.url} alt={item.alt || ""} className="h-full w-full object-cover" />
                      ) : (
                        <Film className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <Input
                        dir="ltr"
                        value={item.url}
                        onChange={(e) => updateItem(i, { url: e.target.value })}
                        placeholder={hero.mode === "video" || hero.mode === "videoSlider" ? "/videos/hero.mp4 یا https://…" : "/images/hero-bg-main.webp یا https://…"}
                        className="text-xs"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          dir="ltr"
                          value={item.posterUrl || ""}
                          onChange={(e) => updateItem(i, { posterUrl: e.target.value })}
                          placeholder="poster (فقط ویدیو — تصویر پیش‌نمایش)"
                          className="text-xs"
                        />
                        <Input
                          value={item.alt || ""}
                          onChange={(e) => updateItem(i, { alt: e.target.value })}
                          placeholder="متن جایگزین (alt) برای سئو"
                          className="text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* تنظیمات نمایش */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <Label>شدت لایهٔ تیره (خوانایی متن)</Label>
                    <span className="tabular-nums text-muted-foreground">{Math.round(hero.overlayOpacity * 100)}%</span>
                  </div>
                  <Slider
                    value={[Math.round(hero.overlayOpacity * 100)]}
                    min={0}
                    max={90}
                    step={5}
                    onValueChange={([v]) => setHero((h) => ({ ...h, overlayOpacity: v / 100 }))}
                  />
                  <p className="text-xs text-muted-foreground">هرچه بیشتر، متن هیرو خواناتر ولی تصویر تیره‌تر</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <Label>فاصلهٔ اسلایدها (ثانیه)</Label>
                    <span className="tabular-nums text-muted-foreground">{hero.intervalSec}s</span>
                  </div>
                  <Slider
                    value={[hero.intervalSec]}
                    min={3}
                    max={30}
                    step={1}
                    onValueChange={([v]) => setHero((h) => ({ ...h, intervalSec: v }))}
                  />
                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 text-sm">
                      <Switch checked={hero.muted} onCheckedChange={(v) => setHero((h) => ({ ...h, muted: v }))} />
                      بی‌صدا
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <Switch checked={hero.loop} onCheckedChange={(v) => setHero((h) => ({ ...h, loop: v }))} />
                      تکرار
                    </label>
                  </div>
                </div>
              </div>

              {/* پیش‌نمایش زنده */}
              {hero.items.some((i) => i.url) && (
                <div className="rounded-xl border overflow-hidden">
                  <div className="relative aspect-[21/9] bg-zinc-950">
                    {hero.items.filter((i) => i.url).map((item, idx) => {
                      const isVideo = /\.(mp4|webm|mov)$/i.test(item.url);
                      return (
                        <div
                          key={idx}
                          className="absolute inset-0 transition-opacity"
                          style={{ opacity: idx === 0 ? 1 : 0 }}
                        >
                          {isVideo ? (
                            item.posterUrl ? (
                              <img src={item.posterUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-white/40">
                                <Film className="h-10 w-10" />
                              </div>
                            )
                          ) : (
                            <img src={item.url} alt={item.alt || ""} className="h-full w-full object-cover" />
                          )}
                        </div>
                      );
                    })}
                    <div
                      className="absolute inset-0 bg-black"
                      style={{ opacity: hero.overlayOpacity }}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-4">
                      <div className="text-lg sm:text-2xl font-bold">پیش‌نمایش پس‌زمینهٔ هیرو</div>
                      <div className="text-xs sm:text-sm text-white/80 mt-1">این متن روی پس‌زمینهٔ انتخابی شما نمایش داده می‌شود</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-muted/40 text-xs text-muted-foreground">
                    <Eye className="h-3.5 w-3.5" />
                    پیش‌نمایش — اسلاید اول نمایش داده می‌شود؛ در سایت همهٔ اسلایدها با کراس‌فید تعویض می‌شوند
                  </div>
                </div>
              )}
            </Card>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => window.open("/", "_blank")}
              className="gap-1.5"
            >
              <ExternalLink className="h-4 w-4" /> مشاهدهٔ سایت
            </Button>
            <Button onClick={() => void saveHero()} disabled={heroSaving} className="gap-1.5">
              {heroSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              ذخیرهٔ پس‌زمینهٔ هیرو
            </Button>
          </div>
        </TabsContent>

        {/* ═══ تب سئو ═══ */}
        <TabsContent value="seo" className="space-y-4 mt-4">
          {/* پیش‌نمایش لینک — همان چیزی که هنگام ارسال لینک در واتساپ/تلگرام دیده می‌شود */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Monitor className="h-4 w-4 text-primary" />
              پیش‌نمایش لینک (هنگام اشتراک‌گذاری در واتساپ / تلگرام / اینستاگرام)
            </div>
            {/* شبیه‌ساز کارت پیش‌نمایش */}
            <div className="rounded-xl border bg-white dark:bg-zinc-900 overflow-hidden max-w-md mx-auto shadow-sm" dir="rtl">
              {seo.ogImage ? (
                <img src={seo.ogImage} alt="" className="w-full aspect-[1.91/1] object-cover bg-muted" />
              ) : (
                <div className="w-full aspect-[1.91/1] bg-gradient-to-br from-emerald-500/20 to-amber-500/20 flex items-center justify-center">
                  <ImageIcon className="h-10 w-10 text-muted-foreground/40" />
                </div>
              )}
              <div className="p-3 space-y-1">
                <div className="text-[11px] text-muted-foreground" dir="ltr">ren.ofoghplus.ir</div>
                <div className="text-sm font-semibold leading-snug line-clamp-2">
                  {seo.ogTitle || seo.metaTitle || "عنوان پیش‌نمایش لینک"}
                </div>
                <div className="text-xs text-muted-foreground line-clamp-2">
                  {seo.ogDescription || seo.metaDescription || "توضیح پیش‌نمایش لینک در این بخش نمایش داده می‌شود."}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>عنوان پیش‌نمایش لینک (OG Title)</Label>
                <Input
                  value={seo.ogTitle}
                  onChange={(e) => setSeo((s) => ({ ...s, ogTitle: e.target.value }))}
                  placeholder="رنتال — پلتفرم مدیریت اجاره تجهیزات"
                />
                <p className="text-xs text-muted-foreground">{seo.ogTitle.length} کاراکتر</p>
              </div>
              <div className="space-y-1.5">
                <Label>تصویر پیش‌نمایش لینک (OG Image)</Label>
                <Input
                  dir="ltr"
                  value={seo.ogImage}
                  onChange={(e) => setSeo((s) => ({ ...s, ogImage: e.target.value }))}
                  placeholder="/og-image.png یا https://…"
                />
                <p className="text-xs text-muted-foreground">اندازهٔ پیشنهادی: ۱۲۰۰×۶۳۰ پیکسل</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>توضیح پیش‌نمایش لینک (OG Description)</Label>
              <Textarea
                value={seo.ogDescription}
                onChange={(e) => setSeo((s) => ({ ...s, ogDescription: e.target.value }))}
                rows={2}
                placeholder="بدون اکسل و تماس تلفنی؛ تقویم موجودی، قرارداد دیجیتال…"
              />
            </div>
          </Card>

          {/* متای گوگل */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Search className="h-4 w-4 text-primary" />
              نتیجهٔ گوگل (Meta)
            </div>
            {/* شبیه‌ساز نتیجهٔ گوگل */}
            <div className="rounded-xl border bg-white p-4 max-w-lg mx-auto" dir="rtl">
              <div className="text-xs text-emerald-700" dir="ltr">ren.ofoghplus.ir</div>
              <div className="text-lg text-[#1a0dab] hover:underline cursor-pointer line-clamp-1 mt-0.5">
                {seo.metaTitle || "عنوان نتیجهٔ گوگل"}
              </div>
              <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                {seo.metaDescription || "توضیح متا که زیر عنوان در نتایج گوگل نمایش داده می‌شود…"}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>عنوان متا (Meta Title)</Label>
                <Input
                  value={seo.metaTitle}
                  onChange={(e) => setSeo((s) => ({ ...s, metaTitle: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">{seo.metaTitle.length}/۶۰ کاراکتر پیشنهادی</p>
              </div>
              <div className="space-y-1.5">
                <Label>کلمات کلیدی</Label>
                <Input
                  value={seo.metaKeywords}
                  onChange={(e) => setSeo((s) => ({ ...s, metaKeywords: e.target.value }))}
                  placeholder="اجاره تجهیزات, مدیریت اجاره, …"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>توضیح متا (Meta Description)</Label>
              <Textarea
                value={seo.metaDescription}
                onChange={(e) => setSeo((s) => ({ ...s, metaDescription: e.target.value }))}
                rows={2}
              />
              <p className="text-xs text-muted-foreground">{seo.metaDescription.length}/۱۶۰ کاراکتر پیشنهادی</p>
            </div>
          </Card>

          {/* شبکه‌های اجتماعی */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-3 font-semibold text-sm">
              <Globe className="h-4 w-4 text-primary" />
              لینک شبکه‌های اجتماعی (سئو)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">اینستاگرام</Label>
                <Input dir="ltr" value={seo.social.instagram} onChange={(e) => setSeo((s) => ({ ...s, social: { ...s.social, instagram: e.target.value } }))} placeholder="https://instagram.com/…" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">تلگرام</Label>
                <Input dir="ltr" value={seo.social.telegram} onChange={(e) => setSeo((s) => ({ ...s, social: { ...s.social, telegram: e.target.value } }))} placeholder="https://t.me/…" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">لینکدین</Label>
                <Input dir="ltr" value={seo.social.linkedin} onChange={(e) => setSeo((s) => ({ ...s, social: { ...s.social, linkedin: e.target.value } }))} placeholder="https://linkedin.com/…" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">توییتر / X</Label>
                <Input dir="ltr" value={seo.social.twitter} onChange={(e) => setSeo((s) => ({ ...s, social: { ...s.social, twitter: e.target.value } }))} placeholder="https://x.com/…" />
              </div>
            </div>
          </Card>

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => window.open("/", "_blank")}
              className="gap-1.5"
            >
              <ExternalLink className="h-4 w-4" /> مشاهدهٔ سایت
            </Button>
            <Button onClick={() => void saveSeo()} disabled={seoSaving} className="gap-1.5">
              {seoSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              ذخیرهٔ تنظیمات سئو
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

"use client";

// ============================================================
// components/views/superadmin/hero-media-tab.tsx (v76)
// ============================================================
// مدیریت کامل پس‌زمینهٔ هیروی لندینگ از پنل سوپرادمین:
//  • حالت‌ها: بدون پس‌زمینه / تصویر / ویدیو / اسلایدر تصویر / اسلایدر ویدیو
//  • آپلود مستقیم فایل (تصویر/ویدیو) یا URL خارجی https
//  • تنظیم شدت لایهٔ تیره (خوانایی متن)، فاصلهٔ اسلاید، طول کراس‌فید
//  • پیش‌نمایش زندهٔ کوچک در پنل + دکمهٔ مشاهدهٔ سایت
// ذخیره → POST /api/platform/hero-media → کش سرور باطل → رفرش لندینگ
// ============================================================

import * as React from "react";
import {
  Loader2, Save, Plus, Trash2, Upload, Eye, Image as ImageIcon,
  Video, Images, Film, RefreshCw, MonitorPlay, GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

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

const DEFAULT_CFG: HeroCfg = {
  mode: "none",
  items: [],
  overlayOpacity: 0.55,
  intervalSec: 6,
  transitionSec: 0.8,
  muted: true,
  loop: true,
};

const MODES: { value: HeroMode; label: string; icon: React.ElementType; hint: string }[] = [
  { value: "none", label: "بدون پس‌زمینه (گرافیکی اصلی)", icon: ImageIcon, hint: "هیروی گرافیکی لایه‌ای پیش‌فرض سایت" },
  { value: "image", label: "تصویر ثابت", icon: ImageIcon, hint: "یک تصویر full-bleed پشت متن هیرو" },
  { value: "video", label: "ویدیو", icon: Video, hint: "یک ویدیوی حلقه‌ای بی‌صدا (autoplay)" },
  { value: "slider", label: "اسلایدر تصویر", icon: Images, hint: "چند تصویر با کراس‌فید نرم" },
  { value: "videoSlider", label: "اسلایدر ویدیو", icon: Film, hint: "چند ویدیو با تعویض خودکار" },
];

export function HeroMediaTab() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [cfg, setCfg] = React.useState<HeroCfg>(DEFAULT_CFG);
  const [uploadingIdx, setUploadingIdx] = React.useState<number | null>(null);

  const adminToken = React.useMemo(() => {
    try { return localStorage.getItem("hoshhesab_admin_token") || ""; } catch { return ""; }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/platform/hero-media", {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (data?.success && data?.data) {
        setCfg({ ...DEFAULT_CFG, ...data.data });
      }
    } catch {
      /* offline — keep defaults */
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  React.useEffect(() => { load(); }, [load]);

  const setMode = (mode: HeroMode) => setCfg((c) => ({ ...c, mode }));

  const addItem = () => setCfg((c) => ({
    ...c,
    items: [...c.items, { url: "", posterUrl: "", alt: "" }].slice(0, 8),
  }));

  const updateItem = (i: number, patch: Partial<HeroItem>) =>
    setCfg((c) => ({
      ...c,
      items: c.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)),
    }));

  const removeItem = (i: number) =>
    setCfg((c) => ({ ...c, items: c.items.filter((_, idx) => idx !== i) }));

  const uploadFile = async (i: number, file: File, field: "url" | "posterUrl") => {
    if (file.size > 100 * 1024 * 1024) {
      toast({ title: "فایل بزرگ است", description: "حداکثر ۱۰۰ مگابایت", variant: "destructive" });
      return;
    }
    setUploadingIdx(i);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/files/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) throw new Error(data?.error || "خطا در آپلود");
      updateItem(i, { [field]: data?.data?.url ?? data?.url });
      toast({ title: "آپلود شد", description: "فایل با موفقیت بارگذاری شد" });
    } catch (e) {
      toast({
        title: "خطا در آپلود",
        description: e instanceof Error ? e.message : "خطا",
        variant: "destructive",
      });
    } finally {
      setUploadingIdx(null);
    }
  };

  const save = async () => {
    // اعتبارسنجی: حالت رسانه‌ای نیاز به آیتم معتبر دارد
    if (cfg.mode !== "none") {
      const need = cfg.mode === "image" || cfg.mode === "video" ? 1 : 2;
      const valid = cfg.items.filter((it) => it.url.trim());
      if (valid.length < need) {
        toast({
          title: "آیتم کافی نیست",
          description: cfg.mode === "image" || cfg.mode === "video"
            ? "حداقل ۱ فایل/URL لازم است"
            : "اسلایدر حداقل ۲ آیتم لازم دارد",
          variant: "destructive",
        });
        return;
      }
    }
    setSaving(true);
    try {
      const payload: HeroCfg = {
        ...cfg,
        items: cfg.items
          .filter((it) => it.url.trim())
          .map((it) => ({
            url: it.url.trim(),
            posterUrl: it.posterUrl?.trim() || undefined,
            alt: it.alt?.trim() || undefined,
          })),
      };
      const res = await fetch("/api/platform/hero-media", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) throw new Error(data?.error || "خطا در ذخیره");
      setCfg({ ...DEFAULT_CFG, ...data.data });
      toast({ title: "ذخیره شد", description: "پس‌زمینهٔ هیرو به‌روز شد — صفحهٔ اصلی را رفرش کنید" });
    } catch (e) {
      toast({
        title: "ذخیره ناموفق",
        description: e instanceof Error ? e.message : "خطا",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 p-1">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const modeMeta = MODES.find((m) => m.value === cfg.mode)!;
  const isSlider = cfg.mode === "slider" || cfg.mode === "videoSlider";
  const isVideo = cfg.mode === "video" || cfg.mode === "videoSlider";
  const needItems = cfg.mode === "none" ? 0 : isSlider ? 2 : 1;

  return (
    <div className="space-y-5 p-1">
      {/* ===== هدر ===== */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold">
            <MonitorPlay className="h-5 w-5 text-primary" />
            پس‌زمینهٔ هیروی صفحهٔ اصلی
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            تصویر، ویدیو یا اسلایدر پشت تیتر اصلی لندینگ — بلافاصله پس از ذخیره اعمال می‌شود
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className="ml-1 h-4 w-4" /> بازخوانی
          </Button>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="ml-1 h-4 w-4 animate-spin" /> : <Save className="ml-1 h-4 w-4" />}
            ذخیره
          </Button>
        </div>
      </div>

      {/* ===== انتخاب حالت ===== */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">نوع پس‌زمینه</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = cfg.mode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMode(m.value)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition-all hover:border-primary/50 ${
                    active ? "border-primary bg-primary/10" : "border-border"
                  }`}
                  aria-pressed={active}
                >
                  <Icon className={`h-6 w-6 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-[11px] font-bold leading-4">{m.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Eye className="h-3.5 w-3.5" /> {modeMeta.hint}
          </p>
        </CardContent>
      </Card>

      {/* ===== آیتم‌های رسانه ===== */}
      {cfg.mode !== "none" ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm">
              فایل‌ها {needItems > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {cfg.items.filter((i) => i.url.trim()).length} / حداقل {needItems}
                </Badge>
              )}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={addItem} disabled={cfg.items.length >= 8}>
              <Plus className="ml-1 h-4 w-4" /> افزودن
            </Button>
          </CardHeader>
          <CardContent>
            {cfg.items.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                هنوز فایلی اضافه نشده — «افزودن» بزنید و فایل آپلود کنید یا URL بدهید
              </p>
            ) : (
              <ScrollArea className="max-h-96">
                <div className="space-y-3 pr-3">
                  {cfg.items.map((item, i) => (
                    <div key={i} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl border p-3">
                      <div className="flex flex-col items-center gap-1 pt-1">
                        <GripVertical className="h-4 w-4 text-muted-foreground/40" />
                        <span className="text-[10px] font-bold text-muted-foreground">{i + 1}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                          <Input
                            dir="ltr"
                            placeholder={isVideo ? "آدرس ویدیو — /uploads/... یا https://" : "آدرس تصویر — /uploads/... یا https://"}
                            value={item.url}
                            onChange={(e) => updateItem(i, { url: e.target.value })}
                            className="text-xs"
                          />
                          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors hover:bg-accent">
                            {uploadingIdx === i ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                            آپلود فایل
                            <input
                              type="file"
                              className="hidden"
                              accept={isVideo ? "video/mp4,video/webm,video/ogg" : "image/png,image/jpeg,image/webp,image/avif"}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) uploadFile(i, f, "url");
                                e.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>
                        {isVideo ? (
                          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                            <Input
                              dir="ltr"
                              placeholder="پوستر (تصویر پیش‌نمایش ویدیو — اختیاری)"
                              value={item.posterUrl || ""}
                              onChange={(e) => updateItem(i, { posterUrl: e.target.value })}
                              className="text-xs"
                            />
                            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors hover:bg-accent">
                              <Upload className="h-4 w-4" /> آپلود پوستر
                              <input
                                type="file"
                                className="hidden"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) uploadFile(i, f, "posterUrl");
                                  e.currentTarget.value = "";
                                }}
                              />
                            </label>
                          </div>
                        ) : null}
                        <Input
                          placeholder="متن جایگزین alt (سئو و دسترس‌پذیری — اختیاری)"
                          value={item.alt || ""}
                          onChange={(e) => updateItem(i, { alt: e.target.value })}
                          className="text-xs"
                        />
                        {/* پیش‌نمایش */}
                        {item.url.trim() ? (
                          <div className="overflow-hidden rounded-lg border bg-muted/40">
                            {isVideo ? (
                              <video
                                src={item.url}
                                poster={item.posterUrl || undefined}
                                className="h-28 w-full object-cover"
                                muted
                                playsInline
                                preload="metadata"
                              />
                            ) : (
                                              <img
                                src={item.url}
                                alt={item.alt || `اسلاید ${i + 1}`}
                                className="h-28 w-full object-cover"
                                loading="lazy"
                              />
                            )}
                          </div>
                        ) : null}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeItem(i)}
                        aria-label={`حذف آیتم ${i + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* ===== تنظیمات نرمی / خوانایی ===== */}
      {cfg.mode !== "none" ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">تنظیمات نمایش</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* شدت لایهٔ تیره */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">لایهٔ تیرهٔ خوانایی متن</Label>
                <Badge variant="outline" className="tabular-nums">
                  {Math.round(cfg.overlayOpacity * 100)}٪
                </Badge>
              </div>
              <Slider
                value={[Math.round(cfg.overlayOpacity * 100)]}
                min={0}
                max={85}
                step={5}
                onValueChange={(v) => setCfg((c) => ({ ...c, overlayOpacity: (v[0] ?? 55) / 100 }))}
              />
              <p className="text-[11px] text-muted-foreground">
                هرچه بیشتر، متن هیرو خواناتر ولی مدیا کم‌رنگ‌تر — پیشنهاد: ۵۰–۶۵٪
              </p>
            </div>

            {isSlider ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">فاصلهٔ تعویض اسلاید</Label>
                    <Badge variant="outline" className="tabular-nums">{cfg.intervalSec} ثانیه</Badge>
                  </div>
                  <Slider
                    value={[cfg.intervalSec]}
                    min={3}
                    max={30}
                    step={1}
                    onValueChange={(v) => setCfg((c) => ({ ...c, intervalSec: v[0] ?? 6 }))}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">طول کراس‌فید</Label>
                    <Badge variant="outline" className="tabular-nums">
                      {cfg.transitionSec.toLocaleString("fa-IR")} ثانیه
                    </Badge>
                  </div>
                  <Slider
                    value={[Math.round(cfg.transitionSec * 10)]}
                    min={3}
                    max={20}
                    step={1}
                    onValueChange={(v) => setCfg((c) => ({ ...c, transitionSec: (v[0] ?? 8) / 10 }))}
                  />
                </div>
              </div>
            ) : null}

            {isVideo ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-xs font-bold">بی‌صدا</p>
                    <p className="text-[11px] text-muted-foreground">پیشنهاد: روشن (autoplay مرورگرها فقط بی‌صدا مجاز است)</p>
                  </div>
                  <Switch
                    checked={cfg.muted}
                    onCheckedChange={(v) => setCfg((c) => ({ ...c, muted: v }))}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-xs font-bold">تکرار حلقه‌ای</p>
                    <p className="text-[11px] text-muted-foreground">ویدیو پس از پایان از اول پخش می‌شود</p>
                  </div>
                  <Switch
                    checked={cfg.loop}
                    onCheckedChange={(v) => setCfg((c) => ({ ...c, loop: v }))}
                  />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* ===== نکتهٔ عملکرد ===== */}
      <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-[11px] leading-5 text-muted-foreground">
        نکته: ویدیوهای سنگین (بیش از ~۵MB) سرعت بارگذاری اولیهٔ صفحه را برای کاربران اینترنت ضعیف پایین می‌آورند.
        برای بهترین سرعت، ویدیوی کوتاه (۱۰–۲۰ ثانیه)، رزولوشن 720p و فرمت MP4/H.264 یا WebM استفاده کنید؛
        اسلایدر تصویر با فایل‌های WebP/AVIF کم‌حجم، سریع‌ترین گزینه است. ویدیوهای غیرفعال در اسلایدر دانلود نمی‌شوند.
      </p>
    </div>
  );
}

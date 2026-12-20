"use client";

import * as React from "react";
import {
  Link2,
  RefreshCw,
  Trash2,
  Plus,
  Loader2,
  Search,
  Save,
  Eye,
  Image as ImageIcon,
  Globe,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

/* ============================================================
 * SiteMetaTab — ویرایش پیش‌نمایش لینک (OG/سوشال) از پنل ادمین (v78)
 * ============================================================
 *  • لیست متاهای ثبت‌شده + پیش‌نمایش زندهٔ کارت سوشال (تیتر/توضیح/عکس)
 *  • افزودن/ویرایش هر مسیر: عنوان، توضیح، تصویر OG، نوع کارت توییتر،
 *    نام سایت، locale و noindex
 *  • ذخیره از PUT /api/site-meta و اثر فوری روی generateMetadata صفحات
 * ============================================================ */

interface SiteMetaRow {
  id: string;
  path: string;
  title: string;
  description: string;
  ogImage: string | null;
  twitterCard: string;
  siteName: string;
  locale: string;
  noindex: boolean;
  updatedAt: string;
}

const EMPTY_FORM = {
  path: "/",
  title: "",
  description: "",
  ogImage: "",
  twitterCard: "summary_large_image",
  siteName: "رنتال",
  locale: "fa_IR",
  noindex: false,
};

export function SiteMetaTab({ token }: { token: string }) {
  const { toast } = useToast();
  const [items, setItems] = React.useState<SiteMetaRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({ ...EMPTY_FORM });

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/site-meta", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setItems(data.items ?? []);
      else throw new Error(data.error || "خطا");
    } catch (e) {
      toast({ title: "خطا در بارگذاری", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setDialogOpen(true);
  };

  const openEdit = (row: SiteMetaRow) => {
    setEditingId(row.id);
    setForm({
      path: row.path,
      title: row.title,
      description: row.description,
      ogImage: row.ogImage ?? "",
      twitterCard: row.twitterCard,
      siteName: row.siteName,
      locale: row.locale,
      noindex: row.noindex,
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.path.startsWith("/")) {
      toast({ title: "مسیر نامعتبر", description: "مسیر باید با / شروع شود (مثلاً /pricing)", variant: "destructive" });
      return;
    }
    if (!form.title.trim() || !form.description.trim()) {
      toast({ title: "عنوان و توضیح الزامی است", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/site-meta", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "خطا در ذخیره");
      toast({ title: "ذخیره شد", description: `پیش‌نمایش ${form.path} به‌روزرسانی شد` });
      setDialogOpen(false);
      void load();
    } catch (e) {
      toast({ title: "خطا در ذخیره", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, path: string) => {
    if (!confirm(`حذف متای «${path}»؟ پیش‌نمایش این صفحه به حالت پیش‌فرض برمی‌گردد.`)) return;
    try {
      const res = await fetch(`/api/site-meta?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast({ title: "حذف شد" });
      void load();
    } catch (e) {
      toast({ title: "خطا در حذف", description: (e as Error).message, variant: "destructive" });
    }
  };

  const filtered = items.filter(
    (i) =>
      !query ||
      i.path.includes(query) ||
      i.title.includes(query) ||
      i.description.includes(query)
  );

  const ogSrc = (row: { ogImage: string | null; path: string; title: string }) =>
    row.ogImage || `/api/og?title=${encodeURIComponent(row.title.slice(0, 80))}&type=default`;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Link2 className="h-4.5 w-4.5 text-primary" />
              پیش‌نمایش لینک (OG / سوشال مدیا)
            </CardTitle>
            <p className="mt-1.5 text-xs leading-6 text-muted-foreground">
              وقتی لینک هر صفحه را در تلگرام، واتس‌اپ، لینکدین یا گوگل می‌فرستید، همین عنوان، توضیح و
              تصویر نمایش داده می‌شود. هر صفحه را اینجا ویرایش کنید — تغییرات فوراً روی سایت اعمال می‌شود.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              بروزرسانی
            </Button>
            <Button size="sm" onClick={openNew}>
              <Plus className="h-4 w-4" />
              صفحهٔ جدید
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="جستجو در مسیرها..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pr-9"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin me-2" /> در حال بارگذاری...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              هنوز متایی ثبت نشده — با «صفحهٔ جدید» اولین پیش‌نمایش دلخواه خود را بسازید.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filtered.map((row) => (
                <div key={row.id} className="group rounded-xl border bg-card p-3.5 transition-shadow hover:shadow-md">
                  {/* پیش‌نمایش زندهٔ کارت سوشال */}
                  <div className="overflow-hidden rounded-lg border bg-popover" dir="rtl">
                    <div className="flex h-32 items-center justify-center bg-secondary/60">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ogSrc(row)}
                        alt={`پیش‌نمایش ${row.path}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                      />
                    </div>
                    <div className="border-t bg-popover p-2.5">
                      <p className="truncate text-[11px] font-semibold text-muted-foreground" dir="ltr">
                        ren.ofoghplus.ir{row.path === "/" ? "" : row.path}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-extrabold text-foreground">{row.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-[11.5px] text-muted-foreground">{row.description}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="font-mono text-[10px]" dir="ltr">{row.path}</Badge>
                      {row.noindex && <Badge variant="destructive" className="text-[10px]">noindex</Badge>}
                      {row.twitterCard === "summary" && <Badge variant="outline" className="text-[10px]">کارت کوچک</Badge>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(row)} title="ویرایش">
                        <Save className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => void remove(row.id, row.path)} title="حذف">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-4.5 w-4.5 text-primary" />
              {editingId ? "ویرایش پیش‌نمایش لینک" : "پیش‌نمایش جدید برای صفحه"}
            </DialogTitle>
            <DialogDescription>
              عنوان و توضیح کوتاه و جذاب بنویسید؛ این متن در تلگرام/گوگل دیده می‌شود (عنوان ~۶۰ و توضیح ~۱۵۵ کاراکتر).
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="meta-path">مسیر صفحه</Label>
              <Input
                id="meta-path"
                dir="ltr"
                placeholder="/pricing یا / یا /blog/my-post"
                value={form.path}
                onChange={(e) => setForm((f) => ({ ...f, path: e.target.value }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="meta-title">عنوان پیش‌نمایش</Label>
              <Input
                id="meta-title"
                placeholder="عنوانی که در سوشال مدیا دیده می‌شود"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                maxLength={120}
              />
              <p className="text-[11px] text-muted-foreground">{form.title.length}/۶۰ کاراکتر پیشنهادی</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="meta-desc">توضیح پیش‌نمایش</Label>
              <Textarea
                id="meta-desc"
                placeholder="خلاصهٔ جذاب محتوای صفحه"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
                maxLength={400}
              />
              <p className="text-[11px] text-muted-foreground">{form.description.length}/۱۵۵ کاراکتر پیشنهادی</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="meta-og" className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" />
                تصویر پیش‌نمایش (آدرس تصویر — خالی = خودکار)
              </Label>
              <Input
                id="meta-og"
                dir="ltr"
                placeholder="/og-image.png یا /api/og?title=...&type=default"
                value={form.ogImage}
                onChange={(e) => setForm((f) => ({ ...f, ogImage: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>نوع کارت توییتر</Label>
                <Select value={form.twitterCard} onValueChange={(v) => setForm((f) => ({ ...f, twitterCard: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="summary_large_image">کارت بزرگ (پیشنهادی)</SelectItem>
                    <SelectItem value="summary">کارت کوچک</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="meta-site" className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" /> نام سایت
                </Label>
                <Input
                  id="meta-site"
                  value={form.siteName}
                  onChange={(e) => setForm((f) => ({ ...f, siteName: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="meta-noindex" className="text-[13px]">noindex (از ایندکس گوگل حذف شود)</Label>
                <p className="mt-0.5 text-[11px] text-muted-foreground">فقط برای صفحاتی که نمی‌خواهید در گوگل بیایند</p>
              </div>
              <Switch id="meta-noindex" checked={form.noindex} onCheckedChange={(v) => setForm((f) => ({ ...f, noindex: v }))} />
            </div>

            {/* پیش‌نمایش زنده */}
            <div className="rounded-xl border bg-popover p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> پیش‌نمایش زنده
              </p>
              <div className="overflow-hidden rounded-lg border bg-popover" dir="rtl">
                <div className="flex h-28 items-center justify-center bg-secondary/60">
                  {form.ogImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.ogImage} alt="پیش‌نمایش" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-[11px] text-muted-foreground">تصویر خودکار بر اساس عنوان ساخته می‌شود</span>
                  )}
                </div>
                <div className="border-t p-2.5">
                  <p className="truncate text-[11px] text-muted-foreground" dir="ltr">ren.ofoghplus.ir{form.path === "/" ? "" : form.path}</p>
                  <p className="mt-0.5 truncate text-[13px] font-extrabold">{form.title || "عنوان پیش‌نمایش..."}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] text-muted-foreground">{form.description || "توضیح کوتاه صفحه..."}</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>انصراف</Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              ذخیرهٔ پیش‌نمایش
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

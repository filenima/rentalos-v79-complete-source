"use client";

/**
 * BlogManager — مدیریت کامل وبلاگ از پنل کاربر (درخواست مالک — «تمام وبلاگ‌ها
 * باید توی پنل ادمین باشه و بشه مدیریتشون کرد»)
 *
 * امکانات:
 *  - آمار کلی (کل / منتشرشده / پیش‌نویس / زمان‌بندی‌شده / آرشیو)
 *  - جدول با صفحه‌بندی سرور (۲۵تایی) + جستجوی زنده + فیلتر وضعیت/دسته + مرتب‌سازی
 *  - انتخاب گروهی + عملیات گروهی (انتشار / لغو انتشار / آرشیو / حذف)
 *  - ویرایشگر کامل: عنوان، نامک، خلاصه، محتوا، دسته، برچسب‌ها، تصویر شاخص
 *    و تمام فیلدهای سئو (عنوان متا، توضیحات متا، کلمه کلیدی، OG، canonical)
 *  - انتشار / لغو انتشار / حذف تک‌مقاله با تأیید
 *  - پیش‌نمایش لینک مقاله در سایت
 *
 * APIها:
 *  - GET    /api/blog/admin?page&limit&search&status&category&sort
 *  - POST   /api/blog/admin              (ایجاد)
 *  - GET    /api/blog/admin/[id]         (دریافت کامل برای ویرایشگر)
 *  - PATCH  /api/blog/admin/[id]         (ذخیره)
 *  - DELETE /api/blog/admin/[id]         (حذف)
 *  - POST   /api/blog/admin/bulk         (عملیات گروهی)
 */

import * as React from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  RefreshCw,
  Loader2,
  FileText,
  Newspaper,
  Clock,
  Archive,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  X,
  MoreHorizontal,
  Globe,
  Sparkles,
  AlertCircle,
  CalendarDays,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { authFetch } from "@/lib/auth-fetch";
import { toPersianDigits } from "@/lib/persian";

// ─── انواع ───

interface PostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  category: string;
  tags: string[];
  status: string;
  publishedAt: string | null;
  readingTime: number;
  focusKeyword: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  updatedAt: string;
  scheduledPublishAt: string | null;
}

interface Stats {
  total: number;
  published: number;
  draft: number;
  scheduled: number;
  archived: number;
}

interface CategoryInfo {
  name: string;
  count: number;
}

interface EditorState {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  coverImage: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  ogImage: string;
  canonicalUrl: string;
  status: string;
}

const EMPTY_EDITOR: EditorState = {
  id: null,
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  category: "مدیریت اجاره",
  tags: "",
  coverImage: "",
  metaTitle: "",
  metaDescription: "",
  focusKeyword: "",
  ogImage: "",
  canonicalUrl: "",
  status: "DRAFT",
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  PUBLISHED: { label: "منتشرشده", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
  DRAFT: { label: "پیش‌نویس", cls: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20" },
  SCHEDULED: { label: "زمان‌بندی‌شده", cls: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20" },
  ARCHIVED: { label: "آرشیو", cls: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20" },
};

function formatJalali(date: string | null): string {
  if (!date) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "short", day: "numeric" }).format(new Date(date));
  } catch {
    return "—";
  }
}

export function BlogManager() {
  const { toast } = useToast();

  // لیست + صفحه‌بندی
  const [posts, setPosts] = React.useState<PostRow[]>([]);
  const [stats, setStats] = React.useState<Stats>({ total: 0, published: 0, draft: 0, scheduled: 0, archived: 0 });
  const [categories, setCategories] = React.useState<CategoryInfo[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // فیلترها
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [sort, setSort] = React.useState("updatedAt");

  // انتخاب گروهی
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  // ویرایشگر
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editor, setEditor] = React.useState<EditorState>(EMPTY_EDITOR);
  const [editorLoading, setEditorLoading] = React.useState(false);
  const [editorSaving, setEditorSaving] = React.useState(false);

  // حذف
  const [deleteTarget, setDeleteTarget] = React.useState<PostRow | "bulk" | null>(null);
  const [bulkBusy, setBulkBusy] = React.useState(false);

  const LIMIT = 25;

  // debounce جستجو
  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // بارگذاری لیست
  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        sort,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);

      const res = await authFetch(`/api/blog/admin?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setPosts(json.data);
        setTotal(json.total);
        setStats(json.stats);
        setCategories(json.categories || []);
        setHasMore(json.hasMore);
      } else {
        setLoadError(json.error || "خطا در دریافت مقالات");
      }
    } catch {
      setLoadError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, categoryFilter, sort]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // انتخاب‌ها با تغییر صفحه ریست شوند
  React.useEffect(() => {
    setSelected(new Set());
  }, [page, debouncedSearch, statusFilter, categoryFilter]);

  const allOnPageSelected = posts.length > 0 && posts.every((p) => selected.has(p.id));
  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        posts.forEach((p) => next.delete(p.id));
      } else {
        posts.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ─── ویرایشگر ───

  const openNew = () => {
    setEditor({ ...EMPTY_EDITOR });
    setEditorOpen(true);
  };

  const openEdit = async (row: PostRow) => {
    setEditorOpen(true);
    setEditorLoading(true);
    try {
      const res = await authFetch(`/api/blog/admin/${row.id}`, { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        const p = json.data;
        setEditor({
          id: p.id,
          title: p.title || "",
          slug: p.slug || "",
          excerpt: p.excerpt || "",
          content: p.content || "",
          category: p.category || "مدیریت اجاره",
          tags: Array.isArray(p.tags) ? p.tags.join(", ") : "",
          coverImage: p.coverImage || "",
          metaTitle: p.metaTitle || "",
          metaDescription: p.metaDescription || "",
          focusKeyword: p.focusKeyword || "",
          ogImage: p.ogImage || "",
          canonicalUrl: p.canonicalUrl || "",
          status: p.status || "DRAFT",
        });
      } else {
        toast({ title: "خطا", description: json.error || "مقاله بارگذاری نشد", variant: "destructive" });
        setEditorOpen(false);
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
      setEditorOpen(false);
    } finally {
      setEditorLoading(false);
    }
  };

  const saveEditor = async (publishNow?: boolean) => {
    if (!editor.title.trim()) {
      toast({ title: "عنوان الزامی است", variant: "destructive" });
      return;
    }
    setEditorSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: editor.title.trim(),
        slug: editor.slug.trim(),
        excerpt: editor.excerpt,
        content: editor.content,
        category: editor.category,
        tags: editor.tags,
        coverImage: editor.coverImage,
        metaTitle: editor.metaTitle,
        metaDescription: editor.metaDescription,
        focusKeyword: editor.focusKeyword,
        ogImage: editor.ogImage,
        canonicalUrl: editor.canonicalUrl,
        status: publishNow ? "PUBLISHED" : editor.status,
      };
      const res = editor.id
        ? await authFetch(`/api/blog/admin/${editor.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await authFetch("/api/blog/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      const json = await res.json();
      if (json.success) {
        toast({
          title: editor.id ? "مقاله ذخیره شد" : "مقاله جدید ساخته شد",
          description: publishNow ? "در سایت منتشر شد." : undefined,
        });
        setEditorOpen(false);
        void load();
      } else {
        toast({ title: "ذخیره ناموفق", description: json.error || "دوباره تلاش کنید", variant: "destructive" });
      }
    } catch {
      toast({ title: "ذخیره ناموفق", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setEditorSaving(false);
    }
  };

  // ─── عملیات تک‌مقاله ───

  const togglePublish = async (row: PostRow) => {
    const newStatus = row.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const res = await authFetch(`/api/blog/admin/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        toast({ title: newStatus === "PUBLISHED" ? "منتشر شد" : "به پیش‌نویس برگشت" });
        void load();
      } else {
        toast({ title: "خطا", description: json.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setBulkBusy(true);
    try {
      if (deleteTarget === "bulk") {
        const res = await authFetch("/api/blog/admin/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete", ids: Array.from(selected) }),
        });
        const json = await res.json();
        if (json.success) {
          toast({ title: `${toPersianDigits(json.count)} مقاله حذف شد` });
        } else {
          toast({ title: "خطا", description: json.error, variant: "destructive" });
        }
      } else {
        const res = await authFetch(`/api/blog/admin/${deleteTarget.id}`, { method: "DELETE" });
        const json = await res.json();
        if (json.success) toast({ title: "مقاله حذف شد" });
        else toast({ title: "خطا", description: json.error, variant: "destructive" });
      }
      setDeleteTarget(null);
      void load();
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setBulkBusy(false);
    }
  };

  const bulkAction = async (action: string) => {
    if (selected.size === 0) return;
    if (action === "delete") {
      setDeleteTarget("bulk");
      return;
    }
    setBulkBusy(true);
    try {
      const res = await authFetch("/api/blog/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids: Array.from(selected) }),
      });
      const json = await res.json();
      if (json.success) {
        const labels: Record<string, string> = {
          publish: "منتشر شد",
          unpublish: "به پیش‌نویس برگشت",
          archive: "آرشیو شد",
        };
        toast({ title: `${toPersianDigits(json.count)} مقاله ${labels[action] || "به‌روزرسانی شد"}` });
        void load();
      } else {
        toast({ title: "خطا", description: json.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا", description: "ارتباط با سرور برقرار نشد", variant: "destructive" });
    } finally {
      setBulkBusy(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  // ─── رندر ───

  return (
    <div className="space-y-4">
      {/* آمار */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: "کل مقالات", value: stats.total, icon: FileText, cls: "text-primary" },
          { label: "منتشرشده", value: stats.published, icon: CheckCircle2, cls: "text-emerald-600 dark:text-emerald-400" },
          { label: "پیش‌نویس", value: stats.draft, icon: Pencil, cls: "text-amber-600 dark:text-amber-400" },
          { label: "زمان‌بندی‌شده", value: stats.scheduled, icon: Clock, cls: "text-sky-600 dark:text-sky-400" },
          { label: "آرشیو", value: stats.archived, icon: Archive, cls: "text-zinc-500" },
        ].map((s) => (
          <Card key={s.label} className="p-4 flex items-center gap-3">
            <div className={`rounded-xl bg-muted/60 p-2.5 ${s.cls}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-bold tabular-nums">{toPersianDigits(String(s.value))}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* نوار ابزار */}
      <Card className="p-3 sm:p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در عنوان، نامک، خلاصه یا کلمه کلیدی…"
              className="pr-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="پاک کردن جستجو"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="وضعیت" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                <SelectItem value="PUBLISHED">منتشرشده</SelectItem>
                <SelectItem value="DRAFT">پیش‌نویس</SelectItem>
                <SelectItem value="SCHEDULED">زمان‌بندی‌شده</SelectItem>
                <SelectItem value="ARCHIVED">آرشیو</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="دسته" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">همه دسته‌ها</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.name} value={c.name}>
                    {c.name} ({toPersianDigits(String(c.count))})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="مرتب‌سازی" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt">آخرین ویرایش</SelectItem>
                <SelectItem value="publishedAt">تاریخ انتشار</SelectItem>
                <SelectItem value="createdAt">تاریخ ایجاد</SelectItem>
                <SelectItem value="title">عنوان (الفبا)</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => void load()} aria-label="بازخوانی">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button onClick={openNew} className="gap-1.5">
              <Plus className="h-4 w-4" />
              مقاله جدید
            </Button>
          </div>
        </div>

        {/* نوار عملیات گروهی */}
        {selected.size > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-muted/40 p-2.5">
            <span className="text-sm font-medium">{toPersianDigits(String(selected.size))} مقاله انتخاب شده</span>
            <div className="h-4 w-px bg-border" />
            <Button size="sm" variant="outline" className="gap-1.5" disabled={bulkBusy} onClick={() => void bulkAction("publish")}>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> انتشار
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={bulkBusy} onClick={() => void bulkAction("unpublish")}>
              <Pencil className="h-3.5 w-3.5 text-amber-600" /> لغو انتشار
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={bulkBusy} onClick={() => void bulkAction("archive")}>
              <Archive className="h-3.5 w-3.5" /> آرشیو
            </Button>
            <Button size="sm" variant="destructive" className="gap-1.5" disabled={bulkBusy} onClick={() => setDeleteTarget("bulk")}>
              <Trash2 className="h-3.5 w-3.5" /> حذف
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              لغو انتخاب
            </Button>
          </div>
        )}
      </Card>

      {/* جدول */}
      <Card className="overflow-hidden">
        {loadError ? (
          <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" onClick={() => void load()}>تلاش مجدد</Button>
          </div>
        ) : loading && posts.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <Newspaper className="h-12 w-12 text-muted-foreground/50" />
            <p className="font-medium">مقاله‌ای یافت نشد</p>
            <p className="text-sm text-muted-foreground">
              {debouncedSearch || statusFilter !== "all" || categoryFilter !== "all"
                ? "فیلترها را تغییر دهید یا جستجوی دیگری امتحان کنید."
                : "اولین مقاله خود را بسازید."}
            </p>
            {!debouncedSearch && statusFilter === "all" && categoryFilter === "all" && (
              <Button onClick={openNew} className="gap-1.5">
                <Plus className="h-4 w-4" /> مقاله جدید
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-muted-foreground">
                  <th className="w-10 p-3">
                    <Checkbox
                      checked={allOnPageSelected}
                      onCheckedChange={toggleAll}
                      aria-label="انتخاب همه"
                    />
                  </th>
                  <th className="p-3 text-right font-medium">عنوان مقاله</th>
                  <th className="p-3 text-right font-medium hidden md:table-cell">دسته</th>
                  <th className="p-3 text-right font-medium">وضعیت</th>
                  <th className="p-3 text-right font-medium hidden lg:table-cell">انتشار</th>
                  <th className="p-3 text-right font-medium hidden xl:table-cell">مطالعه</th>
                  <th className="w-20 p-3" />
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => {
                  const st = STATUS_META[p.status] || { label: p.status, cls: "" };
                  return (
                    <tr
                      key={p.id}
                      className={`border-b last:border-0 transition-colors hover:bg-muted/30 ${selected.has(p.id) ? "bg-primary/5" : ""}`}
                    >
                      <td className="p-3">
                        <Checkbox
                          checked={selected.has(p.id)}
                          onCheckedChange={() => toggleOne(p.id)}
                          aria-label={`انتخاب ${p.title}`}
                        />
                      </td>
                      <td className="p-3 min-w-0 max-w-md">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {p.coverImage ? (
                            
                            <img
                              src={p.coverImage}
                              alt=""
                              className="h-9 w-14 shrink-0 rounded-md object-cover border"
                              loading="lazy"
                            />
                          ) : (
                            <div className="h-9 w-14 shrink-0 rounded-md bg-muted flex items-center justify-center border">
                              <FileText className="h-4 w-4 text-muted-foreground/50" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-medium truncate" title={p.title}>{p.title}</div>
                            <div className="text-xs text-muted-foreground truncate" dir="ltr">/{p.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <Badge variant="outline" className="bg-muted/50">{p.category}</Badge>
                      </td>
                      <td className="p-3">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="p-3 hidden lg:table-cell text-muted-foreground whitespace-nowrap">
                        {formatJalali(p.publishedAt)}
                      </td>
                      <td className="p-3 hidden xl:table-cell text-muted-foreground whitespace-nowrap">
                        {toPersianDigits(String(p.readingTime))} دقیقه
                      </td>
                      <td className="p-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="عملیات">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => void openEdit(p)} className="gap-2">
                              <Pencil className="h-4 w-4" /> ویرایش
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => window.open(`/blog/${p.slug}`, "_blank")}
                              className="gap-2"
                            >
                              <ExternalLink className="h-4 w-4" /> مشاهده در سایت
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void togglePublish(p)} className="gap-2">
                              {p.status === "PUBLISHED" ? (
                                <>
                                  <Pencil className="h-4 w-4" /> لغو انتشار
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-4 w-4" /> انتشار
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(p)}
                              className="gap-2 text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" /> حذف
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* صفحه‌بندی */}
        {total > LIMIT && (
          <div className="flex items-center justify-between gap-3 border-t p-3">
            <div className="text-sm text-muted-foreground">
              صفحه {toPersianDigits(String(page))} از {toPersianDigits(String(totalPages))} — {toPersianDigits(String(total))} مقاله
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="gap-1"
              >
                <ChevronRight className="h-4 w-4" /> قبلی
              </Button>
              {/* شماره صفحات فشرده */}
              <div className="hidden sm:flex items-center gap-1">
                {Array.from({ length: totalPages })
                  .map((_, i) => i + 1)
                  .filter(
                    (n) =>
                      n === 1 ||
                      n === totalPages ||
                      Math.abs(n - page) <= 1
                  )
                  .map((n, idx, arr) => (
                    <React.Fragment key={n}>
                      {idx > 0 && arr[idx - 1] !== n - 1 && (
                        <span className="text-muted-foreground px-1">…</span>
                      )}
                      <Button
                        variant={n === page ? "default" : "outline"}
                        size="sm"
                        className="h-8 w-8 p-0 tabular-nums"
                        onClick={() => setPage(n)}
                      >
                        {toPersianDigits(String(n))}
                      </Button>
                    </React.Fragment>
                  ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
                className="gap-1"
              >
                بعدی <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* ویرایشگر مقاله */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              {editor.id ? "ویرایش مقاله" : "مقاله جدید"}
            </DialogTitle>
            <DialogDescription>
              {editor.id
                ? "محتوا، سئو و وضعیت انتشار مقاله را مدیریت کنید."
                : "مقاله جدید بسازید — پس از انتشار بلافاصله در سایت نمایش داده می‌شود."}
            </DialogDescription>
          </DialogHeader>

          {editorLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-5">
              {/* محتوا */}
              <div className="grid gap-4">
                <div className="space-y-1.5">
                  <Label>عنوان مقاله *</Label>
                  <Input
                    value={editor.title}
                    onChange={(e) => setEditor((s) => ({ ...s, title: e.target.value }))}
                    placeholder="مثلاً: اجاره تجهیزات ساختمانی؛ راهنمای کامل ۱۴۰۴"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>نامک (slug)</Label>
                    <Input
                      dir="ltr"
                      value={editor.slug}
                      onChange={(e) => setEditor((s) => ({ ...s, slug: e.target.value }))}
                      placeholder="building-equipment-rental-guide"
                    />
                    <p className="text-xs text-muted-foreground">خالی بگذارید تا خودکار ساخته شود</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>دسته‌بندی</Label>
                    <Select value={editor.category} onValueChange={(v) => setEditor((s) => ({ ...s, category: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {["مدیریت اجاره", "اجاره تجهیزات", "قرارداد و حقوق", "مالی و مالیات", "بازاریابی و رشد", "آموزش"].map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                        {categories
                          .filter((c) => !["مدیریت اجاره", "اجاره تجهیزات", "قرارداد و حقوق", "مالی و مالیات", "بازاریابی و رشد", "آموزش"].includes(c.name))
                          .map((c) => (
                            <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>خلاصه (excerpt)</Label>
                  <Textarea
                    value={editor.excerpt}
                    onChange={(e) => setEditor((s) => ({ ...s, excerpt: e.target.value }))}
                    rows={2}
                    placeholder="خلاصه‌ای که در لیست بلاگ و نتایج گوگل نمایش داده می‌شود"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>محتوای مقاله (HTML)</Label>
                  <Textarea
                    value={editor.content}
                    onChange={(e) => setEditor((s) => ({ ...s, content: e.target.value }))}
                    rows={14}
                    dir="rtl"
                    className="font-mono text-xs leading-6"
                    placeholder="<h2>عنوان بخش</h2><p>متن مقاله…</p>"
                  />
                  <p className="text-xs text-muted-foreground">
                    {editor.content
                      ? `≈ ${toPersianDigits(String(Math.max(1, Math.round(editor.content.split(/\s+/).filter(Boolean).length / 250))))} دقیقه مطالعه — ${toPersianDigits(editor.content.split(/\s+/).filter(Boolean).length.toLocaleString("fa-IR"))} کلمه`
                      : "محتوا می‌تواند HTML باشد — تیترها، لیست، جدول و…"}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>تصویر شاخص (URL)</Label>
                    <Input
                      dir="ltr"
                      value={editor.coverImage}
                      onChange={(e) => setEditor((s) => ({ ...s, coverImage: e.target.value }))}
                      placeholder="/images/blog/cover.webp"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>برچسب‌ها (با کاما جدا کنید)</Label>
                    <Input
                      value={editor.tags}
                      onChange={(e) => setEditor((s) => ({ ...s, tags: e.target.value }))}
                      placeholder="اجاره تجهیزات، قرارداد، تعرفه"
                    />
                  </div>
                </div>
              </div>

              {/* سئو */}
              <div className="rounded-xl border bg-muted/20 p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-primary" />
                  تنظیمات سئو
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>عنوان متا (Meta Title)</Label>
                    <Input
                      value={editor.metaTitle}
                      onChange={(e) => setEditor((s) => ({ ...s, metaTitle: e.target.value }))}
                      placeholder="اگر خالی باشد، عنوان مقاله استفاده می‌شود"
                    />
                    <p className="text-xs text-muted-foreground">{toPersianDigits(String(editor.metaTitle.length))}/۶۰ کاراکتر</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>کلمه کلیدی کانونی</Label>
                    <Input
                      value={editor.focusKeyword}
                      onChange={(e) => setEditor((s) => ({ ...s, focusKeyword: e.target.value }))}
                      placeholder="اجاره تجهیزات ساختمانی"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>توضیحات متا (Meta Description)</Label>
                  <Textarea
                    value={editor.metaDescription}
                    onChange={(e) => setEditor((s) => ({ ...s, metaDescription: e.target.value }))}
                    rows={2}
                    placeholder="توضیح ۱۵۰ کاراکتری برای نتایج گوگل"
                  />
                  <p className="text-xs text-muted-foreground">{toPersianDigits(String(editor.metaDescription.length))}/۱۶۰ کاراکتر</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>تصویر اشتراک‌گذاری (OG Image)</Label>
                    <Input
                      dir="ltr"
                      value={editor.ogImage}
                      onChange={(e) => setEditor((s) => ({ ...s, ogImage: e.target.value }))}
                      placeholder="/images/og/blog-cover.png"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>آدرس canonical</Label>
                    <Input
                      dir="ltr"
                      value={editor.canonicalUrl}
                      onChange={(e) => setEditor((s) => ({ ...s, canonicalUrl: e.target.value }))}
                      placeholder="https://ren.ofoghplus.ir/blog/..."
                    />
                  </div>
                </div>
              </div>

              {/* انتشار */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm font-medium">
                      {editor.status === "PUBLISHED" ? "منتشرشده" : "پیش‌نویس"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {editor.id
                        ? `آخرین به‌روزرسانی: ${formatJalali(null) && ""}— پس از ذخیره در سایت اعمال می‌شود`
                        : "پس از ساخت می‌توانید منتشر کنید"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={editor.status === "PUBLISHED"}
                    onCheckedChange={(v) =>
                      setEditor((s) => ({ ...s, status: v ? "PUBLISHED" : "DRAFT" }))
                    }
                    aria-label="انتشار"
                  />
                  <span className="text-sm">{editor.status === "PUBLISHED" ? "منتشر شود" : "پیش‌نویس"}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
            <Button
              variant="outline"
              onClick={() => setEditorOpen(false)}
              disabled={editorSaving}
            >
              انصراف
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => void saveEditor(false)}
                disabled={editorSaving || !editor.title.trim()}
                className="gap-1.5"
              >
                {editorSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                ذخیره
              </Button>
              <Button
                onClick={() => void saveEditor(true)}
                disabled={editorSaving || !editor.title.trim()}
                className="gap-1.5"
              >
                {editorSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                ذخیره و انتشار
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* تأیید حذف */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف مقاله</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget === "bulk"
                ? `آیا از حذف ${toPersianDigits(String(selected.size))} مقالهٔ انتخاب‌شده مطمئن هستید؟ این عمل قابل بازگشت نیست.`
                : deleteTarget
                  ? `«${deleteTarget.title}» برای همیشه حذف می‌شود. این عمل قابل بازگشت نیست.`
                  : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkBusy}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void doDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={bulkBusy}
            >
              {bulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              حذف قطعی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

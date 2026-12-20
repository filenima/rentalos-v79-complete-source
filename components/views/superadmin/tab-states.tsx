"use client";

// ============================================================
// components/views/superadmin/tab-states.tsx — وضعیت‌های مشترک تب‌های سوپرادمین
// ============================================================
// ADMIN-UPGRADE — به‌جای اسپینرهای قدیمی، وضعیت‌های استاندارد و حرفه‌ای:
//  • TabError          → خطا با دکمهٔ تلاش دوباره
//  • TabLoading        → عنوان تب + اسکلتون
//  • TabCardsSkeleton  → اسکلتون شبکهٔ کارت‌های آمار
//  • TabTableSkeleton  → اسکلتون جدول (rows × cols)
//  • TabListSkeleton   → اسکلتون لیست ساده
//  • TabEmptyState     → حالت خالی با آیکون و CTA
// ============================================================

import * as React from "react";
import { AlertTriangle, RefreshCw, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// ---------- خطا ----------
export function TabError({
  label = "دریافت اطلاعات ناموفق بود",
  hint,
  onRetry,
}: {
  label?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center" role="alert">
      <AlertTriangle className="h-9 w-9 text-destructive/80" aria-hidden="true" />
      <p className="text-sm font-bold text-foreground">{label}</p>
      {hint ? <p className="max-w-md text-xs leading-6 text-muted-foreground">{hint}</p> : null}
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-1 gap-1.5" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          تلاش دوباره
        </Button>
      ) : null}
    </div>
  );
}

// ---------- لودینگ عنوان‌دار (برای dynamic imports) ----------
export function TabLoading({ title }: { title: string }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={`در حال بارگذاری ${title}`}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded-lg" />
        <Skeleton className="h-6 w-48" />
      </div>
      <TabCardsSkeleton count={4} />
      <TabTableSkeleton rows={5} cols={5} />
    </div>
  );
}

// ---------- اسکلتون کارت‌های آمار ----------
export function TabCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="card-hover">
          <CardContent className="p-4 space-y-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-16" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ---------- اسکلتون جدول ----------
export function TabTableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-xl border border-border overflow-hidden" aria-hidden="true">
      <div className="flex gap-3 border-b border-border bg-muted/40 px-4 py-3">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-3 border-b border-border/60 px-4 py-3.5 last:border-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// ---------- اسکلتون لیست ----------
export function TabListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-border p-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

// ---------- حالت خالی ----------
export function TabEmptyState({
  icon: Icon = Inbox,
  title = "موردی یافت نشد",
  hint,
  action,
}: {
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title?: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <Icon className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
      <p className="text-sm font-bold text-foreground">{title}</p>
      {hint ? <p className="max-w-md text-xs leading-6 text-muted-foreground">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

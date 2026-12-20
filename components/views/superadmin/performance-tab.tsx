"use client";

// ============================================================
// components/views/superadmin/performance-tab.tsx — تب «بهینه‌سازی و سرعت»
// ============================================================
// ADMIN-UPGRADE (F4) — ترکیب سه منبع:
//  ۱) /api/platform/performance — بودجهٔ Web Vitals (LCP/INP/CLS/FCP/TTFB)
//  ۲) /api/platform/db/slow-queries — کوئری‌های کند از حافظهٔ پروسه
//  ۳) سنجش زندهٔ مسیرهای سنگین از سمت مرورگر (latency تخمینی)
// ============================================================

import * as React from "react";
import {
  Activity,
  Database,
  Gauge,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Timer,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabError, TabCardsSkeleton, TabTableSkeleton } from "@/components/views/superadmin/tab-states";

interface BudgetCheckResult {
  metric: string;
  passed: boolean;
  budget: number;
  actual: number;
}
interface PerfReport {
  metrics: BudgetCheckResult[];
  overallStatus: "pass" | "fail";
  passedCount: number;
  failedCount: number;
  generatedAt: string;
}
interface SlowQuery {
  key: string;
  model?: string;
  operation?: string;
  count: number;
  avgMs?: number;
  maxMs?: number;
  lastAt?: string;
}

const METRIC_UNITS: Record<string, string> = {
  CLS: "",
  LCP: "ms",
  FCP: "ms",
  FID: "ms",
  INP: "ms",
  TTFB: "ms",
};

export function PerformanceTab({ token }: { token: string }) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [report, setReport] = React.useState<PerfReport | null>(null);
  const [samples, setSamples] = React.useState(0);
  const [slowQueries, setSlowQueries] = React.useState<SlowQuery[]>([]);
  const [probes, setProbes] = React.useState<Array<{ path: string; ms: number }>>([]);
  const [probing, setProbing] = React.useState(false);

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [perfRes, slowRes] = await Promise.all([
        fetch("/api/platform/performance?days=7", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/platform/db/slow-queries", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!perfRes.ok) throw new Error("گزارش عملکرد دریافت نشد");
      const perfJson = await perfRes.json();
      setReport(perfJson?.data?.report ?? null);
      setSamples(perfJson?.data?.samples ?? 0);
      if (slowRes.ok) {
        const slowJson = await slowRes.json();
        const list = slowJson?.data?.queries ?? slowJson?.data ?? [];
        setProbes(Array.isArray(list) ? [] : []);
        setSlowQueries(Array.isArray(list) ? list : []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setLoading(false);
    }
  }, [token]);

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // سنجش زندهٔ مسیرهای سنگین (از سمت مرورگرِ ادمین)
  const HEAVY_PATHS = ["/", "/blog", "/pricing", "/api/health"];
  const runProbes = React.useCallback(async () => {
    setProbing(true);
    const results: Array<{ path: string; ms: number }> = [];
    for (const p of HEAVY_PATHS) {
      const t0 = performance.now();
      try {
        await fetch(p, { cache: "no-store" });
      } catch {
        /* مسیر خطا هم ثبت می‌شود */
      }
      results.push({ path: p, ms: Math.round(performance.now() - t0) });
    }
    setProbes(results);
    setProbing(false);
  }, []);

  const fmtMs = (v: number) =>
    v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}`;

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
            <Gauge className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-foreground">بهینه‌سازی و سرعت</h3>
            <p className="text-xs text-muted-foreground">
              بودجهٔ Web Vitals، کوئری‌های کند و سنجش زندهٔ مسیرهای سنگین
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => void runProbes()}
            disabled={probing}
          >
            <Zap className={`h-3.5 w-3.5 ${probing ? "animate-pulse" : ""}`} aria-hidden="true" />
            {probing ? "در حال سنجش…" : "سنجش مسیرها"}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => void fetchAll()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            به‌روزرسانی
          </Button>
        </div>
      </div>

      {error && !report ? (
        <TabError
          label="دریافت گزارش عملکرد ناموفق بود"
          hint={error}
          onRetry={() => void fetchAll()}
        />
      ) : loading && !report ? (
        <>
          <TabCardsSkeleton count={4} />
          <TabTableSkeleton rows={5} cols={4} />
        </>
      ) : (
        <>
          {/* کارت‌های خلاصه */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">وضعیت کلی بودجه</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {report?.overallStatus === "pass" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive" aria-hidden="true" />
                  )}
                  <p className="text-lg font-extrabold">
                    {report?.overallStatus === "pass" ? "قبول" : "نیازمند بهبود"}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">متریک‌های پاس‌شده</p>
                <p className="tnum mt-1.5 text-lg font-extrabold">
                  {report?.passedCount ?? 0} از {report?.metrics.length ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">نمونه‌های Web Vitals</p>
                <p className="tnum mt-1.5 text-lg font-extrabold">{samples.toLocaleString("fa-IR")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">کوئری‌های کند ثبت‌شده</p>
                <p className="tnum mt-1.5 text-lg font-extrabold">{slowQueries.length.toLocaleString("fa-IR")}</p>
              </CardContent>
            </Card>
          </div>

          {/* جدول متریک‌ها */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                بودجهٔ Web Vitals (۷ روز اخیر)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>متریک</TableHead>
                    <TableHead>مقدار واقعی</TableHead>
                    <TableHead>بودجه</TableHead>
                    <TableHead>وضعیت</TableHead>
                    <TableHead className="w-32">نسبت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(report?.metrics ?? []).map((m) => {
                    const unit = METRIC_UNITS[m.metric] ?? "";
                    const ratio = m.budget > 0 ? Math.min((m.actual / m.budget) * 100, 100) : 0;
                    return (
                      <TableRow key={m.metric}>
                        <TableCell className="font-bold">{m.metric}</TableCell>
                        <TableCell className="tnum">
                          {m.actual.toFixed(m.metric === "CLS" ? 3 : 0)} {unit}
                        </TableCell>
                        <TableCell className="tnum text-muted-foreground">
                          {m.budget} {unit}
                        </TableCell>
                        <TableCell>
                          {m.passed ? (
                            <Badge className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25">
                              پاس
                            </Badge>
                          ) : (
                            <Badge variant="destructive">رد</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Progress value={ratio} className="h-2" />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* سنجش زندهٔ مسیرها */}
          {probes.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Timer className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  سنجش زندهٔ مسیرهای سنگین (از مرورگر شما)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>مسیر</TableHead>
                      <TableHead>زمان پاسخ</TableHead>
                      <TableHead>وضعیت</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {probes.map((p) => (
                      <TableRow key={p.path}>
                        <TableCell dir="ltr" className="font-mono text-xs">{p.path}</TableCell>
                        <TableCell className="tnum">{p.ms.toLocaleString("fa-IR")} ms</TableCell>
                        <TableCell>
                          {p.ms < 800 ? (
                            <Badge className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25">سریع</Badge>
                          ) : p.ms < 2500 ? (
                            <Badge className="bg-amber-500/15 text-amber-600 hover:bg-amber-500/25">متوسط</Badge>
                          ) : (
                            <Badge variant="destructive">کند</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}

          {/* کوئری‌های کند */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Database className="h-4 w-4 text-rose-500" aria-hidden="true" />
                کوئری‌های کند دیتابیس (حافظهٔ پروسه)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {slowQueries.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  کوئری کندی ثبت نشده — همه‌چیز زیر آستانه است.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>کلید</TableHead>
                      <TableHead>تعداد</TableHead>
                      <TableHead>میانگین</TableHead>
                      <TableHead>بیشینه</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {slowQueries.slice(0, 20).map((q) => (
                      <TableRow key={q.key}>
                        <TableCell dir="ltr" className="font-mono text-xs">{q.key}</TableCell>
                        <TableCell className="tnum">{q.count.toLocaleString("fa-IR")}</TableCell>
                        <TableCell className="tnum">{q.avgMs ? fmtMs(q.avgMs) : "—"}</TableCell>
                        <TableCell className="tnum">{q.maxMs ? fmtMs(q.maxMs) : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default PerformanceTab;

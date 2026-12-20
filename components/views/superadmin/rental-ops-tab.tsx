"use client";

// ============================================================
// components/views/superadmin/rental-ops-tab.tsx — داشبورد عملیات اجاره (F4)
// ============================================================
// آمار بین‌مستأجری کل پلتفرم اجاره — فقط سوپرادمین:
//  • کارت‌ها: شرکت‌های فعال، تجهیزات، قراردادهای جاری، درآمد/وصولی ۳۰ روز
//  • وضعیت تجهیزات و رزروها (نوارهای تجمیعی)
//  • هشدارها: دیرکرد و تسویه‌نشده
//  • ۱۰ شرکت برتر از نظر درآمد ۳۰ روز
// ============================================================

import * as React from "react";
import {
  Building2,
  Package,
  FileSignature,
  Banknote,
  AlertTriangle,
  RefreshCw,
  TrendingUp,
  Wallet,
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

interface RentalOpsData {
  cards: {
    activeTenants: number;
    equipmentTotal: number;
    activeContracts: number;
    overdueReservations: number;
    unsettledCount: number;
    unsettledTotal: number;
    revenue30: number;
    collected30: number;
  };
  equipmentByStatus: Array<{ status: string; count: number }>;
  reservationsByStatus: Array<{ status: string; count: number }>;
  topTenants: Array<{
    tenantId: string;
    tenantName: string;
    subdomain: string | null;
    reservations: number;
    revenue: number;
  }>;
  generatedAt: string;
}

const EQUIPMENT_STATUS_FA: Record<string, string> = {
  AVAILABLE: "آزاد",
  RENTED: "اجاره‌داده‌شده",
  RESERVED: "رزرو‌شده",
  MAINTENANCE: "تعمیرات",
  DAMAGED: "خراب",
  RETIRED: "از رده خارج",
};

const RESERVATION_STATUS_FA: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  CONFIRMED: "تأییدشده",
  ACTIVE: "جاری",
  RETURNED: "بازگشت‌شده",
  OVERDUE: "دیرکرد",
  CANCELLED: "لغوشده",
};

const toman = (v: number) => `${(v / 10_000_000).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} م`;


export function RentalOpsTab({ token }: { token: string }) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<RentalOpsData | null>(null);

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/platform/rental-ops", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("دریافت آمار عملیات ناموفق بود");
      const json = await res.json();
      setData(json?.data ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ناشناخته");
    } finally {
      setLoading(false);
    }
  }, [token]);

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const fmtToman = (v: number) =>
    v > 0 ? `${v.toLocaleString("fa-IR")} تومان` : "—";

  const c = data?.cards;

  return (
    <div className="space-y-6">
      {/* هدر */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-foreground">داشبورد عملیات اجاره</h3>
            <p className="text-xs text-muted-foreground">
              نمای تجمیعی همهٔ شرکت‌های اجاره‌دهندهٔ پلتفرم (۳۰ روز اخیر)
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => void fetchAll()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          به‌روزرسانی
        </Button>
      </div>

      {error && !data ? (
        <TabError
          label="دریافت داشبورد عملیات اجاره ناموفق بود"
          hint={error}
          onRetry={() => void fetchAll()}
        />
      ) : loading && !data ? (
        <>
          <TabCardsSkeleton count={4} />
          <TabTableSkeleton rows={6} cols={4} />
        </>
      ) : c ? (
        <>
          {/* کارت‌ها */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">شرکت‌های فعال</p>
                  <Building2 className="h-4 w-4 text-emerald-600/70" aria-hidden="true" />
                </div>
                <p className="tnum mt-1.5 text-xl font-extrabold">
                  {c.activeTenants.toLocaleString("fa-IR")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">تجهیزات ثبت‌شده</p>
                  <Package className="h-4 w-4 text-teal-600/70" aria-hidden="true" />
                </div>
                <p className="tnum mt-1.5 text-xl font-extrabold">
                  {c.equipmentTotal.toLocaleString("fa-IR")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">قراردادهای جاری</p>
                  <FileSignature className="h-4 w-4 text-cyan-700/70" aria-hidden="true" />
                </div>
                <p className="tnum mt-1.5 text-xl font-extrabold">
                  {c.activeContracts.toLocaleString("fa-IR")}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">درآمد ۳۰ روز</p>
                  <Banknote className="h-4 w-4 text-amber-600/70" aria-hidden="true" />
                </div>
                <p className="tnum mt-1.5 text-xl font-extrabold" title={fmtToman(c.revenue30)}>
                  {toman(c.revenue30)}
                </p>
                <p className="tnum mt-0.5 text-[10px] text-muted-foreground">
                  وصولی: {toman(c.collected30)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* هشدارها */}
          {(c.overdueReservations > 0 || c.unsettledCount > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="border-destructive/30">
                <CardContent className="flex items-center gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-foreground">
                      {c.overdueReservations.toLocaleString("fa-IR")} رزرو با دیرکرد
                    </p>
                    <p className="text-xs text-muted-foreground">
                      تاریخ بازگشت گذشته و هنوز تحویل داده نشده
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-amber-500/30">
                <CardContent className="flex items-center gap-3 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                    <Wallet className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-foreground">
                      {c.unsettledCount.toLocaleString("fa-IR")} تسویه‌نشده — {toman(c.unsettledTotal)}
                    </p>
                    <p className="text-xs text-muted-foreground">ماندهٔ دریافتی قراردادها</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* وضعیت تجهیزات + رزروها */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">وضعیت تجهیزات</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data?.equipmentByStatus.map((s) => {
                  const pct = c.equipmentTotal > 0 ? (s.count / c.equipmentTotal) * 100 : 0;
                  return (
                    <div key={s.status}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {EQUIPMENT_STATUS_FA[s.status] ?? s.status}
                        </span>
                        <span className="tnum text-muted-foreground">
                          {s.count.toLocaleString("fa-IR")} ({Math.round(pct).toLocaleString("fa-IR")}٪)
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  );
                })}
                {!data?.equipmentByStatus.length ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">تجهیزی ثبت نشده</p>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">وضعیت رزروها</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data?.reservationsByStatus.map((s) => {
                  const total = (data?.reservationsByStatus ?? []).reduce((a, b) => a + b.count, 0);
                  const pct = total > 0 ? (s.count / total) * 100 : 0;
                  return (
                    <div key={s.status}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {RESERVATION_STATUS_FA[s.status] ?? s.status}
                        </span>
                        <span className="tnum text-muted-foreground">
                          {s.count.toLocaleString("fa-IR")} ({Math.round(pct).toLocaleString("fa-IR")}٪)
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  );
                })}
                {!data?.reservationsByStatus.length ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">رزروی ثبت نشده</p>
                ) : null}
              </CardContent>
            </Card>
          </div>

          {/* شرکت‌های برتر */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                شرکت‌های برتر — درآمد ۳۰ روز اخیر
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data?.topTenants.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>شرکت</TableHead>
                      <TableHead>رزروها</TableHead>
                      <TableHead>درآمد</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.topTenants.map((t, i) => (
                      <TableRow key={t.tenantId}>
                        <TableCell className="tnum font-bold">{(i + 1).toLocaleString("fa-IR")}</TableCell>
                        <TableCell className="font-medium">
                          {t.tenantName}
                          {t.subdomain ? (
                            <Badge variant="outline" className="ms-2 text-[10px]" dir="ltr">
                              {t.subdomain}
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell className="tnum">{t.reservations.toLocaleString("fa-IR")}</TableCell>
                        <TableCell className="tnum">{fmtToman(t.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  در ۳۰ روز اخیر درآمدی ثبت نشده است.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}

export default RentalOpsTab;

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/platform-middleware";

export const runtime = "nodejs";

/**
 * GET /api/platform/rental-ops — داشبورد عملیات اجاره (بین‌مستأجری) — F4
 *
 * فقط سوپرادمین. آمار تجمیعی کل پلتفرم:
 *  • کارت‌ها: شرکت‌های فعال، تجهیزات، قراردادهای جاری، درآمد ۳۰ روز
 *  • وضعیت تجهیزات بر حسب status
 *  • رزروها بر حسب وضعیت
 *  • دیرکرد / تسویه‌نشده
 *  • ۱۰ شرکت برتر از نظر درآمد ۳۰ روز
 */
export async function GET(req: NextRequest) {
  const auth = await requireSuperAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const since30 = new Date(Date.now() - 30 * 86_400_000);

    const [
      activeTenants,
      equipmentTotal,
      equipmentByStatus,
      reservationsByStatus,
      activeContracts,
      overdueReservations,
      unpaidReservations,
      revenue30Agg,
      topTenantsRaw,
    ] = await Promise.all([
      db.tenant.count({ where: { status: "active" } }),
      db.equipment.count({ where: { deletedAt: null } }),
      db.equipment.groupBy({
        by: ["status"],
        _count: { _all: true },
        where: { deletedAt: null },
      }),
      db.reservation.groupBy({
        by: ["status"],
        _count: { _all: true },
        where: { deletedAt: null },
      }),
      db.rentalContract.count({
        where: { deletedAt: null, status: { in: ["ACTIVE", "DRAFT"] } },
      }),
      db.reservation.count({
        where: {
          deletedAt: null,
          status: { in: ["ACTIVE", "OVERDUE"] },
          endDate: { lt: new Date() },
          actualReturnDate: null,
        },
      }),
      db.reservation.findMany({
        where: {
          deletedAt: null,
          status: { in: ["RETURNED", "ACTIVE", "OVERDUE"] },
          totalAmount: { gt: 0 },
        },
        select: { totalAmount: true, paidAmount: true },
      }),
      db.reservation.aggregate({
        _sum: { totalAmount: true, paidAmount: true },
        where: {
          deletedAt: null,
          createdAt: { gte: since30 },
          status: { notIn: ["DRAFT", "CANCELLED"] },
        },
      }),
      db.reservation.groupBy({
        by: ["tenantId"],
        _sum: { totalAmount: true },
        _count: { _all: true },
        where: {
          deletedAt: null,
          createdAt: { gte: since30 },
          status: { notIn: ["DRAFT", "CANCELLED"] },
        },
        orderBy: { _sum: { totalAmount: "desc" } },
        take: 10,
      }),
    ]);

    // تسویه‌نشده واقعی = مجموع (total - paid) برای قراردادهای تسویه‌نشده
    const unsettledTotal = unpaidReservations.reduce(
      (acc, r) => acc + Math.max(r.totalAmount - r.paidAmount, 0),
      0
    );
    const unsettledCount = unpaidReservations.filter(
      (r) => r.totalAmount - r.paidAmount > 0
    ).length;

    const topTenantIds = topTenantsRaw.map((t) => t.tenantId);
    const tenantsInfo = topTenantIds.length
      ? await db.tenant.findMany({
          where: { id: { in: topTenantIds } },
          select: { id: true, name: true, subdomain: true },
        })
      : [];
    const nameById = new Map(tenantsInfo.map((t) => [t.id, t]));

    const topTenants = topTenantsRaw.map((t) => ({
      tenantId: t.tenantId,
      tenantName: nameById.get(t.tenantId)?.name ?? "—",
      subdomain: nameById.get(t.tenantId)?.subdomain ?? null,
      reservations: t._count._all,
      revenue: t._sum.totalAmount ?? 0,
    }));

    return NextResponse.json({
      success: true,
      data: {
        cards: {
          activeTenants,
          equipmentTotal,
          activeContracts,
          overdueReservations,
          unsettledCount,
          unsettledTotal,
          revenue30: revenue30Agg._sum.totalAmount ?? 0,
          collected30: revenue30Agg._sum.paidAmount ?? 0,
        },
        equipmentByStatus: equipmentByStatus.map((s) => ({
          status: s.status,
          count: s._count._all,
        })),
        reservationsByStatus: reservationsByStatus.map((s) => ({
          status: s.status,
          count: s._count._all,
        })),
        topTenants,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("rental-ops error:", error);
    return NextResponse.json(
      { success: false, error: "خطا در دریافت آمار عملیات اجاره" },
      { status: 500 }
    );
  }
}

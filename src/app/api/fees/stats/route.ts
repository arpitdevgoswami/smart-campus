import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const agg = await prisma.fee.aggregate({
      _sum: { totalAmount: true, paidAmount: true },
      _count: true,
    });

    const totalAmount = agg._sum.totalAmount || 0;
    const paidAmount = agg._sum.paidAmount || 0;
    const outstanding = totalAmount - paidAmount;
    const collectionRate = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;

    const now = new Date();
    const defaultThreshold = new Date(now.getTime() - 30 * 86400000);

    const [overdueCount, defaultRiskCount, paidCount, partialCount] = await Promise.all([
      prisma.fee.count({
        where: { status: { not: "PAID" }, dueDate: { lt: now } },
      }),
      prisma.fee.count({
        where: { status: { not: "PAID" }, dueDate: { lt: defaultThreshold } },
      }),
      prisma.fee.count({ where: { status: "PAID" } }),
      prisma.fee.count({ where: { status: "PARTIAL" } }),
    ]);

    const deptRows = await prisma.$queryRaw<Array<{
      code: string; name: string; total: number; paid: number; rate: number;
    }>>`
      SELECT d.code as code, d.name as name,
             SUM(f.totalAmount) as total,
             SUM(f.paidAmount) as paid,
             CASE WHEN SUM(f.totalAmount) = 0 THEN 0
                  ELSE CAST(SUM(f.paidAmount) AS REAL) / SUM(f.totalAmount) * 100
             END as rate
      FROM Fee f
      JOIN Student s ON f.studentId = s.id
      JOIN Department d ON s.departmentId = d.id
      GROUP BY d.id
      ORDER BY rate DESC
    `;

    return NextResponse.json({
      stats: {
        totalRecords: agg._count,
        totalAmount,
        paidAmount,
        outstanding,
        collectionRate: Math.round(collectionRate * 10) / 10,
        overdueCount,
        defaultRiskCount,
        paidCount,
        partialCount,
      },
      byDepartment: deptRows.map((d) => ({
        code: d.code,
        name: d.name,
        total: Number(d.total),
        paid: Number(d.paid),
        rate: Math.round(Number(d.rate) * 10) / 10,
      })),
    });
  } catch (error) {
    console.error("Fees stats error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
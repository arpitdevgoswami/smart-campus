import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Attendance rate = (PRESENT + LATE) / TOTAL * 100
    const totalAtt = await prisma.attendance.count();
    const attended = await prisma.attendance.count({
      where: { status: { in: ["PRESENT", "LATE"] } },
    });
    const attendanceRate = totalAtt > 0 ? (attended / totalAtt) * 100 : 0;

    // 2. At-risk students = students with attendance < 75%
    const atRiskRaw = await prisma.$queryRaw<Array<{ studentId: string }>>`
      SELECT studentId FROM (
        SELECT studentId,
               CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100 AS rate
        FROM Attendance
        GROUP BY studentId
      ) WHERE rate < 75
    `;
    const atRiskStudents = atRiskRaw.length;

    // 3. Fee collection rate = SUM(paid) / SUM(total) * 100
    const feeStats = await prisma.fee.aggregate({
      _sum: { paidAmount: true, totalAmount: true },
    });
    const totalFees = feeStats._sum.totalAmount || 0;
    const paidFees = feeStats._sum.paidAmount || 0;
    const feeCollectionRate = totalFees > 0 ? (paidFees / totalFees) * 100 : 0;

    // 4. Open critical tickets
    const openCriticalTickets = await prisma.ticket.count({
      where: {
        priority: "CRITICAL",
        status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] },
      },
    });

    // 5. SLA compliance = resolved within SLA / total resolved * 100
    const resolvedTickets = await prisma.ticket.findMany({
      where: {
        status: { in: ["RESOLVED", "CLOSED"] },
        resolvedAt: { not: null },
      },
      select: { createdAt: true, resolvedAt: true, slaHours: true },
    });
    const withinSla = resolvedTickets.filter((t) => {
      if (!t.resolvedAt) return false;
      const hours = (t.resolvedAt.getTime() - t.createdAt.getTime()) / 3600000;
      return hours <= t.slaHours;
    }).length;
    const slaCompliance =
      resolvedTickets.length > 0 ? (withinSla / resolvedTickets.length) * 100 : 0;

    // 6. Campus health score (weighted composite)
    const healthScore =
      0.4 * attendanceRate + 0.3 * feeCollectionRate + 0.3 * slaCompliance;

    // 7. Attendance trend — daily rate across all recorded days
    const trendRaw = await prisma.$queryRaw<
      Array<{ date: number; rate: number }>
    >`
      SELECT date,
             CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100 AS rate
      FROM Attendance
      GROUP BY date
      ORDER BY date ASC
    `;
    const attendanceTrend = trendRaw.map((d) => {
      const dt = new Date(d.date);
      return {
        date: dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        rate: Math.round(d.rate * 10) / 10,
      };
    });

    // 8. Department attendance
    const deptRaw = await prisma.$queryRaw<
      Array<{ code: string; name: string; rate: number }>
    >`
      SELECT d.code AS code, d.name AS name,
             CAST(SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100 AS rate
      FROM Attendance a
      JOIN Student s ON a.studentId = s.id
      JOIN Department d ON s.departmentId = d.id
      GROUP BY d.id
    `;
    const departmentAttendance = deptRaw
      .map((d) => ({
        code: d.code,
        name: d.name,
        rate: Math.round(d.rate * 10) / 10,
      }))
      .sort((a, b) => b.rate - a.rate);

    return NextResponse.json({
      user: { name: session.name, role: session.role },
      kpis: {
        attendanceRate: Math.round(attendanceRate * 10) / 10,
        atRiskStudents,
        feeCollectionRate: Math.round(feeCollectionRate * 10) / 10,
        openCriticalTickets,
        slaCompliance: Math.round(slaCompliance * 10) / 10,
        healthScore: Math.round(healthScore * 10) / 10,
      },
      attendanceTrend,
      departmentAttendance,
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);
    return NextResponse.json({ error: "Failed to load data" }, { status: 500 });
  }
}
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const totals = await prisma.$queryRaw<Array<Record<string, number>>>`
      SELECT
        (SELECT COUNT(*) FROM Student WHERE status = 'ACTIVE') as totalStudents,
        (SELECT COUNT(*) FROM (
          SELECT studentId,
                 CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*),0) * 100 as rate
          FROM Attendance GROUP BY studentId
        ) WHERE rate < 75) as atRisk,
        (SELECT CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*),0) * 100 FROM Attendance) as avgRate,
        (SELECT COUNT(*) FROM Attendance) as totalRecords
    `;

    const deptRows = await prisma.$queryRaw<Array<{
      id: string; code: string; name: string; students: number; avgRate: number;
    }>>`
      SELECT d.id, d.code, d.name,
        COUNT(DISTINCT s.id) as students,
        CASE WHEN COUNT(a.id) = 0 THEN 0
             ELSE CAST(SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(a.id) * 100
        END as avgRate
      FROM Department d
      LEFT JOIN Student s ON s.departmentId = d.id
      LEFT JOIN Attendance a ON a.studentId = s.id
      GROUP BY d.id
    `;

    const atRiskPerDept = await prisma.$queryRaw<Array<{ deptId: string; atRisk: number }>>`
      SELECT d.id as deptId, COUNT(*) as atRisk FROM (
        SELECT a.studentId, s.departmentId,
               CAST(SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*),0) * 100 as rate
        FROM Attendance a JOIN Student s ON a.studentId = s.id
        GROUP BY a.studentId
      ) r JOIN Department d ON r.departmentId = d.id
      WHERE r.rate < 75
      GROUP BY d.id
    `;

    const deptMap = new Map(atRiskPerDept.map((r) => [r.deptId, Number(r.atRisk)]));

    const departments = deptRows
      .map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        students: Number(d.students),
        avgRate: Math.round(Number(d.avgRate) * 10) / 10,
        atRisk: deptMap.get(d.id) || 0,
      }))
      .sort((a, b) => b.avgRate - a.avgRate);

    const trendRaw = await prisma.$queryRaw<Array<{ date: number; rate: number }>>`
      SELECT date,
             CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*),0) * 100 as rate
      FROM Attendance
      GROUP BY date
      ORDER BY date ASC
    `;
    const trend = trendRaw.map((t) => ({
      date: new Date(t.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      rate: Math.round(Number(t.rate) * 10) / 10,
    }));

    return NextResponse.json({
      overall: {
        totalStudents: Number(totals[0].totalStudents),
        atRisk: Number(totals[0].atRisk),
        avgRate: Math.round(Number(totals[0].avgRate) * 10) / 10,
        totalRecords: Number(totals[0].totalRecords),
      },
      departments,
      trend,
    });
  } catch (error) {
    console.error("Attendance summary error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
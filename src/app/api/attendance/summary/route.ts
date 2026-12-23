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

    const courseRows = await prisma.$queryRaw<Array<{
      id: string; code: string; name: string;
      facultyName: string | null; deptCode: string;
      enrolled: number; avgRate: number;
    }>>`
      SELECT c.id, c.code, c.name,
        u.name as facultyName,
        d.code as deptCode,
        (SELECT COUNT(*) FROM Enrollment WHERE courseId = c.id) as enrolled,
        (SELECT CASE WHEN COUNT(*) = 0 THEN 0
                     ELSE CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100
                END FROM Attendance WHERE courseId = c.id) as avgRate
      FROM Course c
      JOIN Department d ON c.departmentId = d.id
      LEFT JOIN Faculty f ON c.facultyId = f.id
      LEFT JOIN User u ON f.userId = u.id
      ORDER BY d.code ASC, c.code ASC
    `;

    const courses = courseRows.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      facultyName: c.facultyName || "Unassigned",
      deptCode: c.deptCode,
      enrolled: Number(c.enrolled),
      avgRate: Math.round(Number(c.avgRate) * 10) / 10,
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
      courses,
    });
  } catch (error) {
    console.error("Attendance summary error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
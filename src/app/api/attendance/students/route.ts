import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const department = request.nextUrl.searchParams.get("department") || "";
    const atRiskOnly = request.nextUrl.searchParams.get("atRisk") === "1";

    const rows = await prisma.$queryRaw<Array<{
      id: string; rollNumber: string; name: string; email: string;
      deptCode: string; deptName: string; semester: number;
      totalDays: number; presentDays: number; rate: number;
    }>>`
      SELECT s.id, s.rollNumber, u.name, u.email,
             d.code as deptCode, d.name as deptName, s.semester,
             COUNT(a.id) as totalDays,
             SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) as presentDays,
             CASE WHEN COUNT(a.id) = 0 THEN 0
                  ELSE CAST(SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(a.id) * 100
             END as rate
      FROM Student s
      JOIN User u ON s.userId = u.id
      JOIN Department d ON s.departmentId = d.id
      LEFT JOIN Attendance a ON a.studentId = s.id
      GROUP BY s.id
      ORDER BY rate ASC
    `;

    let filtered = rows.map((r) => ({
      id: r.id,
      rollNumber: r.rollNumber,
      name: r.name,
      email: r.email,
      deptCode: r.deptCode,
      deptName: r.deptName,
      semester: Number(r.semester),
      totalDays: Number(r.totalDays),
      presentDays: Number(r.presentDays),
      rate: Math.round(Number(r.rate) * 10) / 10,
    }));

    if (department) filtered = filtered.filter((r) => r.deptCode === department);
    if (search) {
      filtered = filtered.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.rollNumber.toLowerCase().includes(search) ||
          r.email.toLowerCase().includes(search)
      );
    }
    if (atRiskOnly) filtered = filtered.filter((r) => r.rate < 75);

    return NextResponse.json({ students: filtered, total: filtered.length });
  } catch (error) {
    console.error("Students list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    let deptFilter: string | null = null;
    if (session.role === "FACULTY") {
      const fac = await prisma.faculty.findUnique({ where: { userId: session.userId } });
      if (fac) deptFilter = fac.departmentId;
    }

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const department = request.nextUrl.searchParams.get("department") || "";
    const semester = request.nextUrl.searchParams.get("semester") || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const atRisk = request.nextUrl.searchParams.get("atRisk") === "1";

    const students = await prisma.student.findMany({
      where: {
        ...(deptFilter ? { departmentId: deptFilter } : {}),
        ...(status ? { status } : {}),
        ...(semester ? { semester: Number(semester) } : {}),
      },
      include: {
        user: { select: { name: true, email: true } },
        department: { select: { id: true, code: true, name: true } },
        _count: { select: { enrollments: true, fees: true } },
      },
      orderBy: { rollNumber: "asc" },
      take: 1000,
    });

    const rates = await prisma.$queryRaw<Array<{ studentId: string; total: number; present: number; rate: number }>>`
      SELECT studentId,
             COUNT(*) as total,
             SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) as present,
             CASE WHEN COUNT(*) = 0 THEN 0
                  ELSE CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100
             END as rate
      FROM Attendance
      GROUP BY studentId
    `;
    const rateMap = new Map(rates.map((r) => [r.studentId, r]));

    let rows = students.map((s) => {
      const r = rateMap.get(s.id);
      return {
        id: s.id,
        rollNumber: s.rollNumber,
        name: s.user.name,
        email: s.user.email,
        deptCode: s.department.code,
        deptName: s.department.name,
        semester: s.semester,
        batchYear: s.batchYear,
        status: s.status,
        enrollments: s._count.enrollments,
        feeRecords: s._count.fees,
        attendanceRate: r ? Math.round(Number(r.rate) * 10) / 10 : 0,
        attendanceTotal: r ? Number(r.total) : 0,
        attendancePresent: r ? Number(r.present) : 0,
      };
    });

    if (department) rows = rows.filter((r) => r.deptCode === department);
    if (search) {
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(search) ||
          r.rollNumber.toLowerCase().includes(search) ||
          r.email.toLowerCase().includes(search)
      );
    }
    if (atRisk) rows = rows.filter((r) => r.attendanceTotal > 0 && r.attendanceRate < 75);

    return NextResponse.json({ students: rows, total: rows.length });
  } catch (error) {
    console.error("Students list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}